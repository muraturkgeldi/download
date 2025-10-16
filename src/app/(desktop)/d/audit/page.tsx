"use client";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Audit(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(
    query(collection(db,"audit_logs"), orderBy("at","desc"), limit(200)),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))
  ),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Audit Logs</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Zaman</th><th>Olay</th><th>Kullanıcı</th><th>Detay</th></tr></thead>
          <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10">
              <td className="px-2 py-1">{r.at?.toDate?.()?.toISOString?.()?.slice(0,19) || "—"}</td>
              <td className="text-center">{r.ev}</td>
              <td className="text-center">{r.uid||"—"}</td>
              <td className="px-2 py-1"><pre className="whitespace-pre-wrap">{JSON.stringify(r.detail)}</pre></td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
