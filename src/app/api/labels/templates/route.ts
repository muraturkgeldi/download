import { db } from "@/lib/firebase/config";
import { doc, getDoc, setDoc, collection, addDoc, serverTimestamp, updateDoc, query, where, getDocs } from "firebase/firestore";
import { NextResponse } from "next/server";

export async function POST(req:Request){
  // body: { action: "clone"|"rollback", id?:string, name?:string, version?:number }
  const { action, id, name, version } = await req.json();
  if (action==="clone" && id){
    const s = await getDoc(doc(db,"label_templates", id));
    if(!s.exists()) return NextResponse.json({ok:false}, {status:404});
    const r:any = s.data(); const ver = Number(r.version||0)+1;
    const add = await addDoc(collection(db,"label_templates"), { ...r, version:ver, isDefault:false, createdAt:serverTimestamp(), createdBy:"ui" });
    return NextResponse.json({ ok:true, id:add.id, version:ver });
  }
  if (action==="rollback" && name && typeof version==="number"){
    const qs = await getDocs(query(collection(db,"label_templates"), where("name","==",name)));
    for (const d of qs.docs){
      const isTarget = (d.data() as any).version===version;
      await updateDoc(doc(db,"label_templates", d.id), { isDefault: isTarget });
    }
    return NextResponse.json({ ok:true });
  }
  return NextResponse.json({ ok:false }, { status:400 });
}
