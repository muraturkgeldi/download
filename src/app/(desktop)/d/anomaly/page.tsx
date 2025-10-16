"use client";
import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export default function Anomaly(){
  const [rows,setRows]=useState<any[]|null>(null);
  async function load(){
    const call = httpsCallable(getFunctions(app),"reportAnomalies");
    const r:any = await call({ days:30, z:2.0 }); setRows(r.data.rows);
  }
  useEffect(()=>{ load(); },[]);

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Anomali Tespiti (z-score ≥ 2)</div>
      <button onClick={load} className="px-3 py-2 rounded bg-white/10">Yenile</button>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>Bugün</th><th>Ortalama</th><th>σ</th><th>Z</th><th>Trend</th></tr></thead>
          <tbody>
            {rows?.map((r,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td><td className="text-center">{r.today}</td>
                <td className="text-center">{r.avg.toFixed(1)}</td><td className="text-center">{r.std.toFixed(1)}</td>
                <td className={`text-center ${Math.abs(r.z)>=3?"text-rose-400":"text-amber-300"}`}>{r.z.toFixed(2)}</td>
                <td className="text-center">{r.trend==="spike"?"↑ spike":"↓ drop"}</td>
              </tr>
            )) || <tr><td colSpan={6} className="px-2 py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
