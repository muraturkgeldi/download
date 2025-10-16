import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, query, where, getDocs, updateDoc, doc } from "firebase/firestore";

export async function POST(req:Request){
  const { carrier="ups", trackNo } = await req.json();
  // Gerçek taşıyıcı çağrısı yerine örnek durumları döndürüyoruz:
  const timeline = [
    { ts: Date.now()-86400000,  status:"InTransit" },
    { ts: Date.now()-3600000,   status:"OutForDelivery" },
    { ts: Date.now()-120000,    status:"Delivered" }
  ];
  // shipment’ı bul ve güncelle
  const snap = await getDocs(query(collection(db,"shipments"), where("trackNo","==", trackNo)));
  if (!snap.size) return NextResponse.json({ok:false,error:"not_found"},{status:404});
  await updateDoc(doc(db,"shipments", snap.docs[0].id), { track: timeline, status: timeline.at(-1)!.status });
  return NextResponse.json({ ok:true, timeline });
}
