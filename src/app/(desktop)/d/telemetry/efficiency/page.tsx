"use client";
import { useEffect, useState } from "react";

export default function Efficiency(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ fetch("/api/bq/efficiency/route").then(r=>r.json()).then(d=>setRows(d.rows||[])); },[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Rota Verimliliği (Son 24s)</div>
      <table className="w-full text-xs">
        <thead className="bg-white/5"><tr><th>Forklift</th><th>Toplam Mesafe</th><th>Boş Mesafe</th><th>Boş %</th></tr></thead>
        <tbody>{rows.map((r:any,i:number)=>(
          <tr key={i} className="border-t border-white/10 text-center">
            <td>{r.forkId}</td>
            <td>{(r.total_dist||0).toFixed(1)}</td>
            <td>{(r.idle_dist||0).toFixed(1)}</td>
            <td className={(r.idle_ratio||0)>0.35?"text-rose-300":"text-emerald-300"}>
              {((r.idle_ratio||0)*100).toFixed(0)}%
            </td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
