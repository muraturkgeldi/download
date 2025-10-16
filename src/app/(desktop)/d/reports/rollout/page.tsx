
"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { Button } from "@/components/ui/button";

export default function RolloutReport(){
  const [data,setData] = useState<any[]>([]);
  const today = new Date().toISOString().slice(0,10);

  useEffect(()=>{
    getDoc(doc(db,"daily_reports",today)).then(s=>setData(s.data()?.forklifts||[]));
  },[today]);

  return (
    <div className="p-4 space-y-3 text-sm">
      <h2 className="text-lg font-semibold">Günlük Forklift Raporu</h2>
      <div className="flex gap-2">
        <Button onClick={()=>location.reload()}>🔁 Yenile</Button>
        <Button onClick={()=>window.open(`/api/reports/daily/export/xlsx?day=${today}`,'_blank')}>📥 Excel</Button>
        <Button onClick={()=>window.open(`/api/reports/daily/export/csv?day=${today}`,'_blank')}>📥 CSV</Button>
      </div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
            <thead className="bg-white/5">
                <tr className="text-left">
                    <th className="p-2">ID</th>
                    <th className="p-2">Operatör</th>
                    <th className="p-2">Checklist</th>
                    <th className="p-2">Sapma</th>
                    <th className="p-2">Olay</th>
                </tr>
            </thead>
            <tbody>
            {data.map((r:any)=>(
                <tr key={r.id} className="border-t border-white/10">
                <td className="p-2">{r.id}</td>
                <td className="p-2">{r.operator}</td>
                <td className="p-2">{r.checklistDone ? "✅" : "❌"}</td>
                <td className="p-2">{r.routeDeviation.toFixed(2)}</td>
                <td className="p-2">{r.incidents}</td>
                </tr>
            ))}
            </tbody>
        </table>
      </div>
    </div>
  );
}
