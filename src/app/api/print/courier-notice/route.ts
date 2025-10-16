import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts } from "pdf-lib";

async function makePDF({ shipmentId, consigneeName, parcelCount, carrierName }:{
  shipmentId:string; consigneeName:string; parcelCount:number; carrierName?:string;
}){
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const draw = (text:string, x:number, y:number, size=12)=> page.drawText(text, { x, y, size, font });

  let y = 800;
  draw("COURIER NOTICE", 40, y, 18); y-=30;
  draw(`Shipment  : ${shipmentId}`, 40, y); y-=20;
  draw(`Consignee : ${consigneeName}`, 40, y); y-=20;
  draw(`Parcels   : ${parcelCount}`, 40, y); y-=20;
  if (carrierName) { draw(`Carrier   : ${carrierName}`, 40, y); y-=20; }
  y-=10; draw("Pieces:", 40, y); y-=20;
  for (let i=1;i<=parcelCount;i++){ draw(`${consigneeName} ${i}/${parcelCount}`, 60, y); y-=16; }

  const bytes = await pdf.save(); // Uint8Array
  const base64 = Buffer.from(bytes).toString("base64");
  return base64;
}

export async function POST(req:Request){
  const { shipmentId, consigneeName, parcelCount, carrierName, hpProfile } = await req.json();
  const base64pdf = await makePDF({ shipmentId, consigneeName, parcelCount:Number(parcelCount||1), carrierName });
  const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/print/queue`, {
    method:"POST",
    body: JSON.stringify({ lang:"PDF", payload: base64pdf, profile: hpProfile || { url:"http://10.0.0.50:631/ipp/print" } })
  });
  const j = await r.json();
  return NextResponse.json(j, { status: r.status });
}
