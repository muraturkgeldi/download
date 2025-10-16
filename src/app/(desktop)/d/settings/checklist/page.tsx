"use client";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";

export default function ChecklistSettings(){
  const [tpl,setTpl]=useState<any>(null);
  useEffect(()=>{ getDoc(doc(db,"checklist_templates","forklift_daily")).then(s=> setTpl(s.data())); },[]);
  if(!tpl) return <div className="p-4 text-sm">Yükleniyor…</div>;

  function addItem(){ setTpl({...tpl, items:[...(tpl.items||[]), {id:crypto.randomUUID(), label:"Yeni madde"}]}); }
  function save(){ setDoc(doc(db,"checklist_templates","forklift_daily"), tpl, { merge:true }); }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Forklift Checklist Şablonu</div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={tpl.active} onChange={e=>setTpl({...tpl, active:e.target.checked})}/>
        Aktif
      </label>
      <div className="space-y-2">
        {(tpl.items||[]).map((it:any,idx:number)=>(
          <div key={it.id} className="flex gap-2">
            <input value={it.label} onChange={e=>{
              const arr=[...tpl.items]; arr[idx]={...it,label:e.target.value}; setTpl({...tpl,items:arr});
            }} className="flex-1 px-3 py-2 rounded bg-white/10 border border-white/10"/>
            <button onClick={()=>{
              const arr=[...tpl.items]; arr.splice(idx,1); setTpl({...tpl,items:arr});
            }} className="px-3 py-2 rounded bg-rose-600">Sil</button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={addItem} className="px-3 py-2 rounded bg-white/10">Madde Ekle</button>
        <button onClick={save} className="px-3 py-2 rounded bg-emerald-600 text-white">Kaydet</button>
      </div>
    </div>
  );
}