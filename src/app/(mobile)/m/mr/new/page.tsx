"use client";
import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewMR(){
  const r=useRouter();
  const [lines,setLines]=useState<{sku:string;qty:string}[]>([{sku:"",qty:""}]);
  function addLine(){ setLines([...lines,{sku:"",qty:""}]); }
  function setLine(i:number, k:"sku"|"qty", v:string){ const c=[...lines]; (c[i] as any)[k]=v; setLines(c); }

  async function save(){
    const clean = lines.filter(l=>l.sku && Number(l.qty)>0).map(l=>({ sku:l.sku.trim().toUpperCase(), qty:Number(l.qty) }));
    if (!clean.length) return alert("Satır ekleyin");
    const ref = await addDoc(collection(db,"material_requests"), {
      code:`MR-${Date.now()}`, from:"ASSEMBLY", to:"WH", status:"open", lines: clean, needAt: new Date().toISOString()
    });
    r.replace(`/m/mr/${ref.id}`);
  }

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4">
      <div className="text-lg font-semibold mb-3">Malzeme Talebi</div>
      {lines.map((l,i)=>(
        <div key={i} className="flex gap-2 mb-2">
          <input value={l.sku} onChange={e=>setLine(i,"sku",e.target.value)} placeholder="SKU"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <input value={l.qty} onChange={e=>setLine(i,"qty",e.target.value)} placeholder="Qty" inputMode="numeric"
                 className="w-24 px-3 py-2 rounded bg-white/10 text-right"/>
        </div>
      ))}
      <div className="flex gap-2">
        <button onClick={addLine} className="px-3 py-2 rounded bg-white/10">Satır ekle</button>
        <button onClick={save} className="ml-auto px-3 py-2 rounded bg-emerald-600">Gönder</button>
      </div>
    </div>
  );
}
