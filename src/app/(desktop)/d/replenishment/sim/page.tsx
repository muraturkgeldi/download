"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useState } from "react";
import { app } from "@/lib/firebase/config";

export default function ReplSimPage(){
  const [prefix,setPrefix]=useState("FG-"); const [days,setDays]=useState("14");
  const [rows,setRows]=useState<any[]|null>(null);

  async function run(){
    const call = httpsCallable(getFunctions(app),"simulateReplenishment");
    const r:any = await call({ days: Number(days||14), skuPrefix: prefix||null });
    setRows(r.data.items);
  }

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="text-lg font-semibold">Replenishment Simülasyonu</div>
      <div className="flex gap-2">
        <input value={prefix} onChange={e=>setPrefix(e.target.value)} placeholder="SKU Prefix" className="px-3 py-2 rounded bg-white/10"/>
        <input value={days} onChange={e=>setDays(e.target.value)} placeholder="Gün (örn 14)" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={run} className="px-3 py-2 rounded bg-emerald-600">Çalıştır</button>
      </div>

      {rows && (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>PICK Qty</th><th>Shipped</th><th>Avg/Day</th><th>DOC</th></tr></thead>
            <tbody>
              {rows.map((r:any)=>(
                <tr key={r.sku} className={`border-t border-white/10 ${r.daysOfCover<3?"bg-rose-900/20":""}`}>
                  <td className="px-2 py-1">{r.sku}</td>
                  <td className="text-center">{r.pickQty}</td>
                  <td className="text-center">{r.shipped}</td>
                  <td className="text-center">{r.avgDaily.toFixed(2)}</td>
                  <td className="text-center">{r.daysOfCover===Infinity?"∞":r.daysOfCover.toFixed(1)}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-white/60">Kayıt yok</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

    