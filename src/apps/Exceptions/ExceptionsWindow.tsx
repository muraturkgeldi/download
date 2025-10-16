"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function ExceptionsWindow(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"exceptions"), orderBy("at","desc")),
    s=>setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  return (
    <div className="p-3 text-sm">
      <div className="font-medium mb-2">İstisnalar</div>
      <div className="rounded-2xl border border-white/10 max-h-[75vh] overflow-auto">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th>Zaman</th><th>Tip</th><th>Not</th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.at?.toDate?.()?r.at.toDate().toLocaleString():"-"}</td>
                <td className="px-2">{r.type||r.policyId||"-"}</td>
                <td className="px-2 truncate">{JSON.stringify(r.ctx||r.data||{})}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={3} className="py-6 text-center text-white/60">Temiz.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
