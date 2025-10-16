"use client";
import { useEffect, useState } from "react";
import { readPerf } from "@/lib/perf";

export default function LabelPerf(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ const id=setInterval(()=> setRows([...readPerf(200)]), 1000); return ()=>clearInterval(id); },[]);
  const avg = (k:string)=> { const f=rows.filter(r=>r.label===k); return f.length? Math.round(f.reduce((a,b)=>a+b.ms,0)/f.length):0; };
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Label Profiler</div>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white/5 p-3"><div className="text-xs opacity-70">parse(avg)</div><div className="text-2xl">{avg("parse")} ms</div></div>
        <div className="rounded-xl bg-white/5 p-3"><div className="text-xs opacity-70">render(avg)</div><div className="text-2xl">{avg("render")} ms</div></div>
        <div className="rounded-xl bg-white/5 p-3"><div className="text-xs opacity-70">samples</div><div className="text-2xl">{rows.length}</div></div>
      </div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Zaman</th><th>Adım</th><th>ms</th></tr></thead>
          <tbody>
            {rows.slice().reverse().map((r,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2 py-1">{new Date(r.at).toLocaleTimeString()}</td>
                <td className="text-center">{r.label}</td>
                <td className="text-center">{Math.round(r.ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
