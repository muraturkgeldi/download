import { barcodeScore, Bc as Barcode } from "@/lib/labels/barcode-score";
import { qrEccSuggest, dmSuggest } from "@/lib/labels/ecc-score";

export type Warning = {
  level: "info" | "warn" | "error";
  code: string;
  msg: string;
};

export function preflightMedia(job:any, printer:any, mediaCfg:any, inkPct:number): Warning[] {
  const profKey = job.media||mediaCfg.default||"paper";
  const prof = mediaCfg.profiles?.[profKey];
  const warns:any[]=[];
  if (!prof) warns.push({ level:"warn", code:"MEDIA_UNKNOWN", msg:`Medya profili bulunamadı (${profKey})` });
  if (inkPct>45 && prof?.speed>3) warns.push({ level:"warn", code:"MEDIA_SPEED", msg:`Kaplama %${inkPct} — hız ${prof.speed}→${Math.max(2,prof.speed-1)}` });
  if (printer?.capabilities?.lang==="TSPL" && profKey==="film") warns.push({ level:"info", code:"MEDIA_TUNE", msg:"TSPL film baskıda DENSITY+HEAT arttırın" });
  return warns;
}

export function preflight(cmds: any[], page: { w: number; h: number }, printer?: any, mediaCfg?: any, inkPct?: number): Warning[] {
  const out: Warning[] = [];

  // Add media-related checks
  if (mediaCfg && inkPct !== undefined) {
    out.push(...preflightMedia({ media: 'default' }, printer, mediaCfg, inkPct));
  }

  cmds.forEach(c => {
    // Barcode Readability Score
    if (c.t === "barcode" || c.t === "qr") {
      const barcodeData: Barcode = {
        sym: c.t === "qr" ? "QR" : (c.sym || "CODE128"),
        data: c.data,
        x: c.x,
        y: c.y,
        w: c.w || 200,
        h: c.h || 80,
        module: c.module,
      };
      const sc = barcodeScore(barcodeData);
      if (sc < 70) {
        out.push({
          level: "warn",
          code: "BC_SCORE_LOW",
          msg: `Barkod okunabilirlik skoru düşük (${sc}/100)`,
        });
      }
    }

    // QR ECC Suggestion
    if (c.t === "qr") {
      const eccWanted = qrEccSuggest(c.data.length, c.module || 2, { w: c.w || 120, h: c.h || 120 });
      if (c.ecc && c.ecc !== eccWanted) {
        out.push({
          level: "warn",
          code: "QR_ECC_SUGGEST",
          msg: `QR ECC '${c.ecc}' → öneri: '${eccWanted}'`,
        });
      }
    }

    // DataMatrix Module Size Check
    if (c.t === "datamatrix") {
      const s = dmSuggest(c.module || 2);
      if ((c.module || 2) < s.module) {
        out.push({
          level: "warn",
          code: "DM_MODULE_SMALL",
          msg: `DM modül küçük (${c.module}). Öneri ≥ ${s.module}px`,
        });
      }
    }

    // Page boundary checks
    if (c.x < 0 || c.y < 0 || (c.x + (c.w || 0)) > page.w || (c.y + (c.h || 0)) > page.h) {
        out.push({ level: "warn", code: "OUT_OF_BOUNDS", msg: `Öğe (${c.t}) sayfa dışına taşıyor.` });
    }
    
    // Printer capability checks
    if (printer?.capabilities) {
        const maxW = printer.capabilities.maxW || 832;
        if ((page.w || 600) > maxW) {
            out.push({ level: "error", code: "PAGE_TOO_WIDE", msg: `Etiket genişliği (${page.w}px) yazıcı max (${maxW}px)` });
        }
    }
  });

  return out;
}
