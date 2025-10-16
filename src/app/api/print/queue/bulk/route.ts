import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";

export async function POST(req:Request){
  // body: { action:"cancel"|"retry", ids:string[] }
  const { action, ids } = await req.json();
  if (!Array.isArray(ids) || !ids.length) return NextResponse.json({ ok:false }, { status:400 });

  const results:any[]=[];
  for (const id of ids){
    try{
      if (action==="cancel"){
        await updateDoc(doc(db,"print_jobs", id), { status:"canceled", canceledAt: serverTimestamp() });
        results.push({ id, ok:true });
      } else if (action==="retry"){
        const s = await getDoc(doc(db,"print_jobs", id)); if(!s.exists()) throw new Error("not-found");
        const r:any = s.data();
        // burada r.profile.lang’e göre yeniden gönder (HP/Argox)
        // await sendRawToPrinter(...) veya IPP...
        await updateDoc(doc(db,"print_jobs", id), { status:"sent", resentAt: serverTimestamp(), retries:(r.retries||0)+1 });
        results.push({ id, ok:true });
      } else throw new Error("bad-action");
    }catch(e:any){ results.push({ id, ok:false, error:String(e.message||e) }); }
  }
  return NextResponse.json({ ok:true, results });
}
