"use client";
import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import JsBarcode from "jsbarcode";
import { parseZplOrTspl, type Cmd } from "@/lib/labels/parser";
import { wrapTr } from "@/lib/labels/wrap-tr";

export default function LabelPreview({ raw, w=600, h=300 }:{ raw:string; w?:number; h?:number }){
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(()=>{
    const cv = ref.current; if(!cv) return;
    const ctx = cv.getContext("2d")!;
    cv.width=w; cv.height=h;

    const cmds:Cmd[] = parseZplOrTspl(raw);

    ctx.fillStyle="#fff"; ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingEnabled = false;

    function drawText(x:number,y:number,size:number,text:string, rot:0|90|180|270=0, dir:"ltr"|"rtl"="ltr"){
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot*Math.PI/180);
      ctx.fillStyle="#000";
      ctx.font=`${Math.max(10,size)}px sans-serif`;
      ctx.direction = dir;
      if (dir==="rtl"){ const w = ctx.measureText(text).width; ctx.fillText(text, -w, 0); }
      else ctx.fillText(text, 0, 0);
      ctx.restore();
    }
    
    function drawRect(x:number,y:number,w:number,h:number,th:number,fill?:boolean, style?: "SOLID"|"DASH"){
      ctx.save();
      ctx.lineWidth = th;
      if (style === "DASH") {
        ctx.setLineDash([6, 4]);
      }
      if (fill){ ctx.fillStyle="#000"; ctx.fillRect(x,y,w,h); }
      else { ctx.strokeStyle="#000"; ctx.strokeRect(x,y,w,h); }
      ctx.restore();
    }

    function roundRect(x:number,y:number,w:number,h:number,r:number,fill:boolean){
      const rr = Math.min(r, Math.min(w,h)/2);
      ctx.beginPath();
      ctx.moveTo(x+rr, y);
      ctx.arcTo(x+w, y, x+w, y+h, rr);
      ctx.arcTo(x+w, y+h, x, y+h, rr);
      ctx.arcTo(x, y+h, x, y, rr);
      ctx.arcTo(x, y, x+w, y, rr);
      ctx.closePath();
      fill ? (ctx.fillStyle = "#000", ctx.fill()) : (ctx.strokeStyle = "#000", ctx.stroke());
    }

    async function drawBarcode(x:number,y:number,h:number, data:string, readable?:boolean){
      const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
      try {
        JsBarcode(svg, data, { format:"CODE128", height: h, width: 2, displayValue:false, margin:0 });
        const xml = new XMLSerializer().serializeToString(svg);
        const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
        const img = new Image();
        await new Promise<void>((res,rej)=>{ img.onload=()=>res(); img.onerror=rej; img.src=url; });
        ctx.drawImage(img, x, y, img.width, img.height);
        if (readable) {
            drawText(x, y + h + 14, 12, data);
        }
      } catch (e) {
        console.error("Barcode generation failed:", e);
        // Fallback placeholder
        drawRect(x, y, 200, h, 2, false);
        drawText(x+6, y+h/2, 12, `BARCODE: ${data}`);
      }
    }


    (async ()=>{
      let FB: any = null;
      for (const c of cmds){
        if (c.t === "field_block") { FB = c; continue; }
        if (c.t === "text"){
            if (FB) {
                ctx.save();
                ctx.font = `${Math.max(10, c.s)}px sans-serif`;
                const measure = (s: string) => ctx.measureText(s).width;
                const res = wrapTr(c.value, FB.width, FB.lines > 0 ? FB.lines : 0, FB.spacing || Math.round(c.s * 1.2), measure);

                res.lines.forEach((ln, i) => {
                    let dx = 0;
                    const w = measure(ln);
                    if (FB.align === "C") dx = (FB.width - w) / 2;
                    else if (FB.align === "R") dx = FB.width - w;

                    const dir = /[\u0590-\u08FF]/.test(ln) ? "rtl" : "ltr";
                    if (dir === "rtl") {
                        dx = FB.align === "L" ? (FB.width - w) : (FB.align === "C" ? (FB.width - w) / 2 : 0);
                    }
                    drawText(c.x + dx, c.y + i * res.leading + c.s, size, ln, c.rot || 0, dir);
                });
                ctx.restore();
                FB = null;
            } else if (c.invert){
                ctx.save();
                ctx.font = `${Math.max(10,c.s)}px sans-serif`;
                const wtxt = ctx.measureText(c.value).width, htxt = c.s*1.2;
                ctx.fillStyle="#000"; ctx.fillRect(c.x, c.y, wtxt+6, htxt);
                ctx.fillStyle="#fff"; drawText(c.x+3, c.y + c.s, c.s, c.value, c.rot||0);
                ctx.restore();
            } else {
                drawText(c.x, c.y + c.s, c.s, c.value, c.rot||0, c.dir);
            }
        } else if (c.t==="qr"){
          const tmp = document.createElement("canvas");
          await QRCode.toCanvas(tmp, c.data||"", { errorCorrectionLevel:"M", width: c.size });
          ctx.drawImage(tmp, c.x, c.y, c.size, c.size);
        } else if (c.t==="barcode"){
            await drawBarcode(c.x, c.y, c.h, c.data, c.readable);
        } else if (c.t === "rect") {
          if (c.r && c.r > 0) {
              roundRect(c.x, c.y, c.w, c.h, c.r, !!c.fill || !!c.invert);
          } else {
              drawRect(c.x, c.y, c.w, c.h, c.th, !!c.fill || !!c.invert, c.style);
          }
        }
      }
    })();
  },[raw,w,h]);

  return <canvas ref={ref} className="rounded-xl border border-black/20 bg-white"/>;
}
