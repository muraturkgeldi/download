import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, Timestamp } from "firebase/firestore";

export async function GET(){
  const since = Timestamp.fromDate(new Date(Date.now() - 24*60*60*1000));
  const snap = await getDocs(
    query(collection(db,"metrics","acc_webhook","errors"), where("at", ">=", since))
  );
  // Opsiyonel: inbound/outbound ayrımı
  const items = snap.docs.map(d=>d.data() as any);
  const inErr  = items.filter(x=>x.dir==="in").length;
  const outErr = items.filter(x=>x.dir==="out").length;
  return NextResponse.json({ ok:true, total: items.length, inErr, outErr });
}
