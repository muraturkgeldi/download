import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts } from "pdf-lib";

async function makePDF({ shipmentId, containerNo, sealNo, lines }:{
  shipmentId:string; containerNo?:string; sealNo?:string; lines:{sku:string; qty:number; piece?:string}[];
}){
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const draw = (t:string,x:number,y:number,size=12)=> page.drawText(t,{x,y,size,font});
  let y=800;
  draw("CONTAINER LOAD LIST",40,y,18); y-=30;
  draw(`Shipment : ${shipmentId}`,40,y); y-=18;
  if (containerNo) { draw(`Container: ${containerNo}`,40,y); y-=18; }
  if (sealNo)      { draw(`Seal     : ${sealNo}`,40,y);      y-=18; }
  y-=8; draw("SKU",40,y); draw("QTY",300,y); draw("PIECE",420,y); y-=14;
  page.drawLine({start:{x:40,y}, end:{x:555,y}, thickness:1}); y-=12;

  for(const r of lines){
    draw(r.sku,40,y); draw(String(r.qty),300,y); if(r.piece) draw(r.piece,420,y); y-=16;
    if (y<80){ page.addPage([595,842]); y=800; }
  }
  const bytes = await pdf.save();
  return Buffer.from(bytes).toString("base64");
}

export async function POST(req:Request){
  const { shipmentId, containerNo, sealNo, lines, hpProfile } = await req.json();
  const base64pdf = await makePDF({ shipmentId, containerNo, sealNo, lines: lines||[] });
  const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/print/queue`, {
    method:"POST",
    body: JSON.stringify({ lang:"PDF", payload: base64pdf, profile: hpProfile || { url:"http://10.0.0.50:631/ipp/print" } })
  });
  const j = await r.json();
  return NextResponse.json(j, { status: r.status });
}
