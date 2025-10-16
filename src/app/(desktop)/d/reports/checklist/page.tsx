
"use client";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function ChecklistReport(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{
    getDocs(query(collection(db,"daily_reports"), orderBy("day","desc")))
      .then(s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))));
  },[]);

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Günlük Forklift Checklist Raporu</div>
      <table className="w-full text-xs border border-white/10">
        <thead className="bg-white/5">
          <tr><th className="px-2 py-1 text-left">Gün</th><th>Toplam</th><th>Tamamlandı</th><th>Eksik</th></tr></thead>
        <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10">
              <td className="px-2 py-1">{r.day}</td>
              <td className="text-center">{r.total}</td>
              <td className="text-center">{r.completed}</td>
              <td className="text-center">{r.missing.length>0 ? r.missing.join(", ") : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
