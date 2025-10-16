import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts } from "pdf-lib";

async function fetchMetrics(){
  try{
    const r = await fetch(process.env.NEXT_PUBLIC_BASE_URL + "/api/reports/closing/metrics", { cache:"no-store" });
    if(!r.ok) return null;
    return await r.json();
  }catch{ return null; }
}

/** Kısa, öz: yapılandırma + test sonuçları */
async function makeClosingPdf(input:{
  project:string; envUrl:string;
  argox?:{host:string; port:number; lang:string};
  hp?:{url:string};
  checks?:{label:string; ok:boolean; note?:string}[];
  metrics?: any;
}){
  const pdf = await PDFDocument.create();
  const helv = await pdf.embedFont(StandardFonts.Helvetica);

  const page = pdf.addPage([595,842]); // A4
  const draw=(t:string,x:number,y:number,s=12)=>page.drawText(t,{x,y,size:s,font:helv});
  let y=800;

  draw("WMS — Kapanış Raporu",40,y,18); y-=28;
  draw(`Proje   : ${input.project||"-"}`,40,y); y-=18;
  draw(`URL     : ${input.envUrl||"-"}`,40,y);  y-=18;
  
  if (input.argox || input.hp) {
    y-=6; draw("Yazıcı Yapılandırması",40,y,14); y-=22;
    if (input.argox) draw(`Argox   : ${input.argox.host}:${input.argox.port} (${input.argox.lang})`,40,y); y-=18;
    if (input.hp) draw(`HP IPP  : ${input.hp.url}`,40,y); y-=24;
  }
  
  // METRİKLER
  if (input.metrics){
    y-=8; draw("Metrikler",40,y,14); y-=22;
    draw(`Print 5dk ort: ${Math.round(input.metrics.print5mAvg||0)} ms`,40,y); y-=18;
    draw(`EOD (bugün): ${input.metrics.eodStatus||"-"}`,40,y); y-=18;
    const s = input.metrics.ship||{};
    draw(`Sevkiyat (bugün) — INTERNAL:${s.internal||0} CONTAINER:${s.container||0} COURIER:${s.courier||0}`,40,y); y-=24;
  }

  // Kontrol listesi
  draw("Smoke / Kontrol Sonuçları",40,y,14); y-=22;
  (input.checks||[]).forEach((c:any)=>{
    const mark = c.ok ? "✓" : "✗";
    draw(`${mark} ${c.label}${c.note?` — ${c.note}`:""}`, 44, y); y-=16;
    if (y<70){ page.addPage([595,842]); y=800; }
  });

  const bytes = await pdf.save();
  return Buffer.from(bytes).toString("base64");
}

export async function POST(req:Request){
  const body = await req.json();
  let metrics = body.metrics;
  if (body.auto) metrics = await fetchMetrics();
  const base64 = await makeClosingPdf({ ...body, metrics });
  return NextResponse.json({ ok:true, base64 });
}
