import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, collection, getDocs, query, where } from "firebase/firestore";

async function generatePdf(uid: string, chartPng?: string) {
  const s = await getDoc(doc(db,"user_scores", uid));
  const score = s.exists()? (s.data() as any).score||0 : 0;
  const qs = await getDocs(query(collection(db,"stock_ledger"), where("by","==",uid)));
  const moves = qs.docs.length;

  const docu = new PDFDocument({ size:"A4", margin:40 });
  const chunks:Uint8Array[]=[]; docu.on("data", (c)=>chunks.push(c)); 
  const done = new Promise<void>(res=> docu.on("end", ()=>res()));

  docu.fontSize(18).text("Kişisel Performans Raporu", { align:"center" }).moveDown();
  docu.fontSize(12).text(`Kullanıcı: ${uid}`);
  docu.text(`Puan: ${score}`);
  docu.text(`İşlem Adedi: ${moves}`);
  docu.moveDown();

  if (chartPng?.startsWith("data:image/png;base64,")){
    const buf = Buffer.from(chartPng.split(",")[1], "base64");
    docu.image(buf, { fit:[520,300] }).moveDown();
    docu.text("Grafik, son 7 gün işlem trendini göstermektedir.");
  }
  
  docu.moveDown().text("Özet:", { underline:true });
  docu.text("- Eğitim ilerlemesi ve stok hareketleri özetlendi.");
  docu.end(); await done;

  const pdf = Buffer.concat(chunks);
  return pdf;
}


export async function GET(_:Request, { params }:{ params:{ uid:string } }){
  const uid=params.uid;
  const pdf = await generatePdf(uid);
  return new NextResponse(pdf, { headers: { "Content-Type":"application/pdf", "Content-Disposition": `attachment; filename="report_${uid}.pdf"` }});
}

export async function POST(req:Request, { params }:{ params:{ uid:string } }){
  const { chartPng } = await req.json();
  const pdf = await generatePdf(params.uid, chartPng);
  return new NextResponse(pdf, { headers: { "Content-Type":"application/pdf" }});
}
