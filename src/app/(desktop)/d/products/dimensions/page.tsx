"use client";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function ProductDims(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"products"), s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);
  const [sku,setSku]=useState(""); const [w,setW]=useState(""); const [c,setC]=useState("");
  async function save(){
    const id=sku.trim().toUpperCase(); if(!id) return;
    await setDoc(doc(db,"products", id), { unitWeight: Number(w||0)||0, unitCube: Number(c||0)||0 }, { merge:true });
    setSku(""); setW(""); setC("");
  }
  return (
    <div className="p-3 text-sm space-y-3">
      <div className="text-lg font-semibold">Ürün Ağırlık/Hacim</div>
      <div className="grid grid-cols-3 gap-2 max-w-xl">
        <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU" className="px-3 py-2 rounded bg-white/10"/>
        <input value={w}   onChange={e=>setW(e.target.value)} placeholder="unitWeight(kg)" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <input value={c}   onChange={e=>setC(e.target.value)} placeholder="unitCube(dm³)" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={save} className="col-span-3 px-3 py-2 rounded bg-emerald-600">Kaydet</button>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>unitW</th><th>unitC</th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.id}</td>
                <td className="text-center">{r.unitWeight??0}</td>
                <td className="text-center">{r.unitCube??0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
