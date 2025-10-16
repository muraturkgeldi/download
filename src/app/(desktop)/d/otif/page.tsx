"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import { app } from "@/lib/firebase/config";

export default function OTIFPage(){
  const [days,setDays]=useState("30");
  const [rows,setRows]=useState<any[]|null>(null);
  const [kpi,setKpi]=useState<any|null>(null);

  async function load(){
    const call = httpsCallable(getFunctions(app),"reportOTIF");
    const r:any = await call({ days: Number(days||30) });
    setRows(r.data.rows); setKpi(r.data.kpi);
  }
  useEffect(()=>{ load(); },[days]);

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="flex items-center gap-2">
        <div className="text-lg font-semibold">OTIF (Plan–Gerçek)</div>
        <input value={days} onChange={e=>setDays(e.target.value)} placeholder="Gün" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={load} className="px-3 py-2 rounded bg-white/10">Yenile</button>
      </div>

      {kpi && (
        <div className="grid grid-cols-4 gap-2">
          <K title="Toplam Plan" v={kpi.total}/>
          <K title="OTIF" v={`${kpi.otif} (${kpi.total? Math.round(100*kpi.otif/kpi.total):0}%)`}/>
          <K title="Full" v={kpi.full}/>
          <K title="On-Time" v={kpi.onTime}/>
        </div>
      )}

      {rows && (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Kod</th><th>Vaade</th><th>Full</th><th>On-Time</th><th>OTIF</th></tr></thead>
            <tbody>
              {rows.map(r=>(
                <tr key={r.id} className="border-t border-white/10">
                  <td className="px-2 py-1">{r.code}</td>
                  <td className="text-center">{r.promised}</td>
                  <td className={`text-center ${r.full? "text-emerald-400":"text-rose-400"}`}>{r.full? "✓":"✗"}</td>
                  <td className={`text-center ${r.onTime? "text-emerald-400":"text-rose-400"}`}>{r.onTime? "✓":"✗"}</td>
                  <td className={`text-center ${r.otif? "text-emerald-400":"text-rose-400"}`}>{r.otif? "✓":"✗"}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-white/60">Plan bulunamadı</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
function K({title,v}:{title:string;v:any}){ return (
  <div className="rounded-2xl border border-white/10 p-3">
    <div className="text-xs opacity-80">{title}</div>
    <div className="text-xl font-semibold">{v}</div>
  </div>
);}
