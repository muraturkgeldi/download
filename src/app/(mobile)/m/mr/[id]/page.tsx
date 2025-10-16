"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function MRDetail({ params }:{ params:{ id:string } }){
  const [mr,setMr]=useState<any>(null);
  useEffect(()=>{(async()=>{ const s=await getDoc(doc(db,"material_requests", params.id)); setMr({id:s.id, ...(s.data() as any)}); })();},[params.id]);
  if (!mr) return <div className="p-4">Yükleniyor…</div>;
  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">{mr.code}</div>
      <div className="text-sm text-white/70">Durum: {mr.status} {mr.waveId? `• Wave: ${mr.waveId.slice(0,6)}`:""}</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="text-left px-2 py-1">SKU</th><th>Qty</th></tr></thead>
          <tbody>
            {(mr.lines||[]).map((l:any,i:number)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2 py-1">{l.sku}</td>
                <td className="text-center">{l.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
