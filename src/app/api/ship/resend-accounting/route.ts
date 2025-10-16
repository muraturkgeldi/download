import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";

export async function POST(req:Request){
  const { shipmentId } = await req.json();
  const s = await getDoc(doc(db,"shipments", shipmentId));
  if (!s.exists()) return NextResponse.json({ ok:false, error:"not-found" }, { status:404 });

  // Basitçe status'u "finalized" yapıp Functions trigger'ını tekrar koşturabiliriz
  // veya doğrudan outbound endpoint'ine POST atabilirsin.
  // Burada sade bırakıyoruz: client tarafı "finalized" güncellemesi yapsın.
  // Daha robust bir çözüm için, doğrudan muhasebe fonksiyonunu tetiklemek daha iyidir.
  await updateDoc(doc(db, "shipments", shipmentId), { status: "finalized", resentAt: new Date().toISOString() });
  
  return NextResponse.json({ ok:true });
}
