import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import bwipjs from "bwip-js";
import { parseZplOrTspl, type Cmd } from "@/lib/labels/parser";
import fs from "node:fs/promises";
import path from "node:path";
import { wrapTr } from "@/lib/labels/wrap-tr";
import { timeit } from "@/lib/perf";
import { embedCached, gcImages } from "@/lib/labels/image-cache";
import { paginate } from "@/lib/print/paginate";
import { pickPrinterProfile } from "@/lib/zpl/asset-profile";

async function getFontByFamily(pdf: PDFDocument, fam: string) {
  if (fam && fam !== "0" && fam !== "A") {
    const p = path.join(process.cwd(), "public", "fonts", `${fam}.ttf`);
    try {
      const buf = await fs.readFile(p);
      return await pdf.embedFont(buf);
    } catch { /* fallback */ }
  }
  return await pdf.embedFont(StandardFonts.Helvetica);
}


async function barcodePng(format:"code128"|"code39"|"itf", data:string, scale=3, height=50){
  const png = await bwipjs.toBuffer({
    bcid: format, text: data, scale, height,
    includetext: false, textxalign: "center"
  });
  return png;
}

async function renderLabel(raw: string, page: any, offx: number, offy: number, pdf: PDFDocument, dim: { pageW: number, pageH: number }) {
  const pageH = dim.pageH;
  
  const cmds:Cmd[] = await timeit("parse", ()=> parseZplOrTspl(raw));

  // ZPL state
  let ZPL_FONT = { family: "0", height: 16, width: 16 };
  let FB: null | { width:number; lines:number; spacing:number; align:"L"|"C"|"R" } = null;


  await timeit("render", async ()=>{
    for (const c of cmds) {
        if (c.t === "font_change") {
            if (c.family) ZPL_FONT.family = c.family;
            if (c.h) ZPL_FONT.height = c.h;
            if (c.w) ZPL_FONT.width = c.w;
        } else if (c.t === "field_block") {
            FB = c;
        } else if (c.t === "img") {
            const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/labels/assets?name=${encodeURIComponent(c.name)}`);
            const a = await r.json();
            if (a?.ok && a.dataPng){
                const bytes = Uint8Array.from(atob(String(a.dataPng).split(",")[1]), c=>c.charCodeAt(0));
                const img = await embedCached(pdf, `${a.name}@v${a.version}`, async ()=> bytes);
                page.drawImage(img, { x:c.x, y:pageH - c.y - c.h, width:c.w, height:c.h });
            }
        } else if (c.t === "text") {
            const font = await getFontByFamily(pdf, c.fontFamily || ZPL_FONT.family);
            const size = c.s;
            const x = offx + c.x;
            const y = offy + c.y;

            page.pushOperators({ name: 'q', args: [] }); // Save graphics state

            const rad = (c.rot || 0) * Math.PI / 180;
            const cos = Math.cos(rad), sin = Math.sin(rad);

            page.pushOperators({ name: 'cm', args: [cos, -sin, sin, cos, x, pageH - y] });

            if (c.invert) {
                const wtxt = font.widthOfTextAtSize(c.value, size);
                const htxt = size * 1.2;
                page.drawRectangle({ x: 0, y: -htxt + size, width: wtxt + 6, height: htxt, color: rgb(0, 0, 0) });
                page.drawText(c.value, { x: 3, y: size / 4, size, font, color: rgb(1, 1, 1) });
            } else if (FB) {
                 const res = wrapTr(
                  c.value,
                  FB.width,
                  FB.lines > 0 ? FB.lines : 0,
                  FB.spacing || Math.round(size * 1.2),
                  (s) => font.widthOfTextAtSize(s, size)
                );
                res.lines.forEach((ln, i) => {
                    let dx = 0;
                    const lw = font.widthOfTextAtSize(ln, size);
                    if (FB!.align === "C") dx = (FB!.width - lw) / 2;
                    else if (FB!.align === "R") dx = FB!.width - lw;
                    page.drawText(ln, { x: dx, y: -(i * res.leading), size, font, color: rgb(0,0,0) });
                });
                FB = null; // Reset FB after use
            } else {
              let textX = 0;
              if (c.dir === 'rtl') {
                textX = -font.widthOfTextAtSize(c.value, size);
              }
              page.drawText(c.value, { x: textX, y: 0, size, font, color: rgb(0,0,0) });
            }
            page.pushOperators({ name: 'Q', args: [] }); // Restore graphics state
        } else if (c.t === "qr") {
            const dataUrl = await QRCode.toDataURL(c.data || "", { errorCorrectionLevel: "M", width: c.size });
            const pngBytes = Buffer.from(dataUrl.split(",")[1] || "", "base64");
            const img = await embedCached(pdf, `qr:${c.data}`, async () => pngBytes);
            page.drawImage(img, { x: offx + c.x, y: pageH - (offy + c.y) - c.size, width: c.size, height: c.size });
        } else if (c.t === "barcode") {
            const png = await barcodePng(c.fmt, c.data || "", c.w, c.h);
            const img = await embedCached(pdf, `bc:${c.data}`, async () => png);
            const w = Math.max(200, c.w*90), h = c.h+10;
            page.drawImage(img, { x: offx + c.x, y: pageH - (offy + c.y) - h, width: w, height: h });
            if (c.readable) {
                const font = await getFontByFamily(pdf, "0");
                page.drawText(c.data, { x: offx + c.x, y: pageH - (offy + c.y) - h - 14, size: 14, font, color: rgb(0,0,0) });
            }
        } else if (c.t === "rect") {
             const x = offx + c.x;
             const y = pageH - (offy + c.y) - c.h;
             const color = (c.invert || c.fill) ? rgb(0,0,0) : undefined;
             const borderColor = rgb(0,0,0);
             const borderWidth = c.th;

             if (c.r && c.r > 0) {
                 page.drawRectangle({ x, y, width: c.w, height: c.h, color, borderColor, borderWidth, borderRadius: c.r, borderDashArray: c.style === 'DASH' ? [6,4] : undefined });
             } else {
                 page.drawRectangle({ x, y, width: c.w, height: c.h, color, borderColor, borderWidth, borderDashArray: c.style === 'DASH' ? [6,4] : undefined });
             }
        }
      }
  });
}

export async function POST(req:Request){
  const body = await req.json();
  const { pageW = 600, pageH = 300, rotate = 0, nup, items, headerData, printer } = body;
  
  const pdf = await PDFDocument.create();

  if (Array.isArray(items)) {
    // Paginate for manifest/invoice
    const { pages } = paginate(items, { w: pageW, h: pageH, top: 40, bottom: 40, lineH: 22, headerH: 60, footerH: 40 });
    for (let p = 0; p < pages.length; p++) {
      const page = pdf.addPage([pageW, pageH]);
      // drawHeader(page, p + 1, pages.length, headerData);
      // drawTable(page, pages[p], { x: 40, y: pageH - 120, lineH: 22, cols: [120, 80, 260, 80] });
      // drawFooter(page, p + 1, pages.length);
    }
  } else {
    // Original label rendering
    const raws: string[] = Array.isArray(body.list) ? body.list : [String(body.raw || "")];
    const { copies = 1, dpi } = body;
    const profile = pickPrinterProfile(printer?.capabilities, dpi);

    const GRID = (nup && nup.cols && nup.rows) ? { cols: nup.cols, rows: nup.rows, gap: nup.gap || 0 } : null;
    const PAGE_W = GRID ? (pageW * GRID.cols + (GRID.cols - 1) * GRID.gap) : pageW;
    const PAGE_H = GRID ? (pageH * GRID.rows + (GRID.rows - 1) * GRID.gap) : pageH;

    const makePage = () => {
      const p = pdf.addPage([PAGE_W, PAGE_H]);
      if (rotate) p.setRotation({ angle: (rotate % 360) * (Math.PI / 180) });
      return p;
    };

    const allLabels = raws.flatMap(raw => Array(copies).fill(raw));

    if (GRID) {
      let page = makePage();
      let i = 0;
      for (const raw of allLabels) {
        const row = Math.floor(i / GRID.cols);
        const col = i % GRID.cols;
        const ox = col * (pageW + GRID.gap);
        const oy = row * (pageH + GRID.gap);
        await renderLabel(raw, page, ox, oy, pdf, { pageW, pageH });
        i++;
        if (i > 0 && i % (GRID.cols * GRID.rows) === 0 && i < allLabels.length) {
          page = makePage();
        }
      }
    } else {
      for (const raw of allLabels) {
        const page = makePage();
        await renderLabel(raw, page, 0, 0, pdf, { pageW, pageH });
      }
    }
  }
  
  gcImages(pdf);
  const base64 = Buffer.from(await pdf.save()).toString("base64");
  return NextResponse.json({ ok: true, base64 });
}
