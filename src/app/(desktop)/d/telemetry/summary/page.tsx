"use client";
import { useEffect, useState } from "react";

export default function TelemetrySummary(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ fetch("/api/bq/summary").then(r=>r.json()).then(d=>setRows(d.rows||[])); },[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Forklift Performans (Son 24s)</div>
      <table className="w-full text-xs">
        <thead className="bg-white/5"><tr><th>Forklift</th><th>Toplam Mesafe (m)</th><th>Ort. Hız (m/s)</th></tr></thead>
        <tbody>
          {rows.map((r:any,i:number)=>(
            <tr key={i} className="border-t border-white/10 text-center">
              <td>{r.forkId}</td><td>{(r.total_meters||0).toFixed(1)}</td><td>{(r.avg_mps||0).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
