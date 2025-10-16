import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function GET(req: Request, { params }:{ params:{ id:string } }){
  const id = params.id;
  const woRef = doc(db, "work_orders", id);
  const woSnap = await getDoc(woRef);
  if (!woSnap.exists()) return new NextResponse("Not found", { status:404 });
  const wo:any = woSnap.data();

  const routingSnap = await getDoc(doc(db,"routings", wo.sku));
  const steps:any[] = routingSnap.exists ? (routingSnap.data() as any).steps||[] : [];

  const origin = new URL(req.url).origin;
  const deep = `${origin}/qr/wo/${id}`;

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const draw = (t:string,x:number,y:number,s=12)=>page.drawText(t,{x,y,size:s,font,color:rgb(0.93,0.95,0.96)});

  draw("WORK ORDER TRAVELER", 40, 800, 16);
  draw(`WO: ${wo.code || id}`, 40, 780);
  draw(`SKU: ${wo.sku}   Qty: ${wo.fgQty}`, 40, 762);
  draw(`WIP: ${wo.wipLoc}  →  FG: ${wo.fgLoc}`, 40, 744);
  draw("QR'ı mobilde okut: Turbo Koşucu", 40, 726);

  const qr = await QRCode.toDataURL(deep, { margin:1, scale:6 });
  const img = await pdf.embedPng(qr);
  page.drawImage(img, { x:460, y:720, width:120, height:120 });

  let y = 690;
  draw("Routing", 40, y); y-=10;
  page.drawLine({ start:{x:40,y}, end:{x:555,y}, thickness:0.5, color:rgb(1,1,1) }); y-=8;
  for (const s of steps){
    draw(`${String(s.op).padStart(2,"0")}  ${s.name}  → ${s.outSku}`, 40, y);
    y -= 16; if (y<60) break;
  }

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    status:200,
    headers:{ "Content-Type":"application/pdf", "Content-Disposition":`inline; filename="wo_${id}_traveler.pdf"` }
  });
}
