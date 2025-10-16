import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, setDoc, getDoc, query, where, orderBy, limit, collection, getDocs } from "firebase/firestore";
import { logVersion } from "./log";

export async function POST(req:Request){
  const { kind, id } = await req.json();
  const q = query(
    collection(db,"versions"),
    where("kind","==",kind), where("id","==",id),
    orderBy("at","desc"), limit(1)
  );
  const s = await getDocs(q);
  if (s.empty) return NextResponse.json({ ok:false, error:"no-history" },{status:404});
  
  const hist:any = s.docs[0].data();
  const coll = kind==="template" ? "label_templates" : "label_assets";

  // Rollback öncesi mevcut durumu logla
  const currentSnap = await getDoc(doc(db, coll, id));
  if (currentSnap.exists()) {
    await logVersion(kind, id, currentSnap.data(), `pre-rollback to v${hist.data.version || '?'}`);
  }

  // Geri yükle
  await setDoc(doc(db, coll, id), hist.data, { merge:false }); 
  return NextResponse.json({ ok:true });
}
