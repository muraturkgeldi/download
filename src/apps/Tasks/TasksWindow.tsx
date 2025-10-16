"use client";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Tasks(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{ const s=await getDocs(collection(db,"tasks")); setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))); })(); },[]);
  
  async function toggleItem(t:any, itemId:string){
    const items = t.items.map((x:any)=> x.id===itemId ? { ...x, ok:!x.ok } : x);
    await updateDoc(doc(db,"tasks", t.id), { items, status: items.every((x:any)=>x.ok) ? "in_progress" : t.status });
  }
  
  async function approve(t:any, me:string){
    const approvals = [...(t.approvals||[]), { by:me, at:Date.now() }];
    const status = approvals.length >= (t.requiredApprovals||1) && (t.items||[]).every((x:any)=>x.ok) ? "done":"in_progress";
    await updateDoc(doc(db,"tasks", t.id), { approvals, status });
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Görevler</div>
      {rows.map(t=>(
        <div key={t.id} className="rounded-xl border border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-medium">{t.title}</div>
            <div className={`text-xs ${t.status==="done"?"text-emerald-300": t.status==="open"?"text-amber-300":"text-blue-300"}`}>{t.status}</div>
          </div>
          <div className="space-y-1">
            {t.items?.map((it:any)=>(
              <label key={it.id} className="flex items-center gap-2">
                <input type="checkbox" checked={!!it.ok} onChange={()=>toggleItem(t,it.id)}/>
                <span>{it.text}</span>
              </label>
            ))}
          </div>
          <div className="text-xs opacity-70">Onay: {t.approvals?.length||0}/{t.requiredApprovals||1}</div>
          <div className="flex gap-2">
            <button onClick={()=>approve(t, "uid_current")} className="px-2 py-1 rounded bg-emerald-700 text-xs">Onay Ver</button>
            <button onClick={async()=> await updateDoc(doc(db,"tasks",t.id), { status:"hold" })} className="px-2 py-1 rounded bg-white/10 text-xs">Beklet</button>
          </div>
        </div>
      ))}
    </div>
  );
}
