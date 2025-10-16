import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function GET(_: Request, { params }:{ params:{ id:string } }){
  const id = params.id;
  const pSnap = await getDoc(doc(db,"packages", id));
  if (!pSnap.exists()) return new NextResponse("Not found", { status:404 });
  const p:any = pSnap.data();

  const linesSnap = await getDocs(query(collection(db,"package_lines"), where("packageId","==", id)));
  const lines = linesSnap.docs.map(d=>d.data() as any);

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595,842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const draw = (t:string,x:number,y:number,s=12)=>page.drawText(t,{x,y,size:s,font,color:rgb(0.93,0.95,0.96)});

  draw("PAKET ETIKETI", 40, 800, 16);
  draw(`PKG: ${id}`, 40, 780);
  draw(`From: ${p.fromLoc||"-"}  To: ${p.toLoc||"-"}  Status: ${p.status}`, 40, 762);
  if (p.sealCode) draw(`Seal: ${p.sealCode}`, 40, 744);

  const qrPng = await QRCode.toDataURL(`PKG:${id}`, { margin:1, scale:6 });
  const qrImg = await pdf.embedPng(qrPng);
  page.drawImage(qrImg, { x:460, y:720, width:120, height:120 });

  let y = 690;
  draw("İçerik", 40, y); y-=10; page.drawLine({ start:{x:40,y}, end:{x:555,y}, thickness:0.5, color:rgb(1,1,1)}); y-=8;

  const items = lines.length ? lines : ((p.comps||[]).map((c:any)=>({ sku:c.sku, qty:c.qty })));
  for (const it of items.slice(0,40)){
    draw(`${it.sku}`, 40, y); draw(`x${it.qty}`, 300, y);
    y -= 16; if (y<60) break;
  }

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), { status:200, headers:{ "Content-Type":"application/pdf", "Content-Disposition":`inline; filename="pkg_${id}.pdf"` } });
}
