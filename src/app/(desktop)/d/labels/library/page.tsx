"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";

export default function LabelLibrary(){
  const [rows,setRows]=useState<any[]>([]);
  const [qStr,setQ]=useState("");
  const [tag,setTag]=useState("");

  useEffect(()=>{ (async()=>{
    const s = await getDocs(query(collection(db,"label_templates"), where("status","==","published"), orderBy("name","asc")));
    setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  })(); },[]);

  const filt = rows.filter(r=> (!qStr || r.name.toLowerCase().includes(qStr.toLowerCase())) && (!tag || (r.tags||[]).includes(tag)));

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="flex gap-2">
        <input value={qStr} onChange={e=>setQ(e.target.value)} placeholder="Ara" className="px-3 py-2 rounded bg-white/10"/>
        <input value={tag} onChange={e=>setTag(e.target.value)} placeholder="Etiket (tag)" className="px-3 py-2 rounded bg-white/10"/>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filt.map(t=>(
          <div key={t.id} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
            <div className="aspect-[4/3] bg-white grid place-items-center">
              {t.cover ? <img src={t.cover} alt={t.name} className="max-w-full max-h-full object-contain"/> : <div className="text-black/40">Önizleme yok</div>}
            </div>
            <div className="p-3">
              <div className="font-semibold">{t.name} <span className="opacity-60">v{t.version}</span></div>
              <div className="text-xs opacity-70">{(t.tags||[]).join(", ")}</div>
              <div className="mt-2 flex gap-2">
                <button onClick={()=> navigator.clipboard.writeText(t.body)} className="px-2 py-1 rounded bg-white/10 text-xs">ZPL Kopyala</button>
                <button onClick={()=> location.href=`/d/labels/playground?tpl=${t.id}`} className="px-2 py-1 rounded bg-emerald-700 text-xs">Kullan</button>
              </div>
            </div>
          </div>
        ))}
        {!filt.length && <p className="col-span-full text-center py-8 text-white/60">Sonuç bulunamadı.</p>}
      </div>
    </div>
  );
}
