import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function GET(_: Request, { params }:{ params:{ id:string } }){
  const id = params.id;
  // shipment & lines
  const shipRef = doc(db, "shipments", id);
  const shipSnap = await getDoc(shipRef);
  if (!shipSnap.exists()) return new NextResponse("Not found", { status:404 });
  const ship:any = shipSnap.data();
  const linesSnap = await getDocs(query(collection(db,"shipment_lines"), where("shipmentId","==", id)));
  const lines = linesSnap.docs.map(d=>d.data() as any);

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const draw = (text:string, x:number, y:number, size=12) => page.drawText(text, { x, y, size, font, color: rgb(0.05, 0.05, 0.05) });

  // Başlık
  draw("SEVKIYAT ETIKETI / IṘSALIYE OZET", 40, 800, 16);
  draw(`Shipment: ${id}`, 40, 780);
  draw(`Durum: ${ship.status || "-"}`, 40, 760);
  draw(`Tarih: ${new Date().toLocaleString()}`, 40, 740);

  // QR
  const qrPng = await QRCode.toDataURL(`SHIP:${id}`, { margin: 1, scale: 6 });
  const qrImage = await pdf.embedPng(qrPng);
  page.drawImage(qrImage, { x: 460, y: 740-100, width: 120, height: 120 });

  // Tablo başlık
  let y = 700;
  draw("SKU", 40, y); draw("Qty", 300, y); draw("From", 360, y); draw("To", 430, y);
  y -= 14; page.drawLine({ start: {x:40,y}, end: {x:555,y}, thickness: 0.5, color: rgb(0.1,0.1,0.1) }); y-=8;

  for (const l of lines.slice(0, 40)) { // basit sınır
    draw(String(l.sku), 40, y);
    draw(String(l.qty), 300, y);
    draw(String(l.from||"-"), 360, y);
    draw(String(l.to||"-"), 430, y);
    y -= 16;
    if (y < 60) break;
  }

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="shipment_${id}.pdf"`
    }
  });
}
