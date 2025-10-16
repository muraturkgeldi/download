
"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";

export default function ReplConsole(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"replenishment_tasks"), orderBy("createdAt","desc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);

  async function gen(){ const call = httpsCallable(getFunctions(), "generateTopUps"); const r:any = await call({ limit: 100 }); alert(`Oluşturulan: ${r.data.created}`); }

  return (
    <div className="p-3 text-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="text-lg font-semibold">İkmal Görevleri</div>
        <button onClick={gen} className="px-3 py-2 rounded bg-emerald-600">Top-Up Görevleri Üret</button>
      </div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>Qty</th><th>From</th><th>To</th><th>Durum</th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td><td className="text-center">{r.qty}</td><td>{r.from}</td><td>{r.to}</td><td className="text-center">{r.status}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-white/60">Görev yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
