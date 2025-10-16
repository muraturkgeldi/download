"use client";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function LoginAudit(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"auth_audit"), orderBy("at","desc")), s=>{
    setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Cihaz Bazlı Girişler</div>
      <table className="w-full text-xs">
        <thead className="bg-white/5">
          <tr><th>Zaman</th><th>Kullanıcı</th><th>Cihaz</th><th>User-Agent</th></tr>
        </thead>
        <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10">
              <td className="px-2 py-1">{new Date(r.at?.seconds? r.at.toDate(): r.at).toLocaleString()}</td>
              <td className="text-center">{r.uid}</td>
              <td className="text-center">{r.device}</td>
              <td className="truncate max-w-[420px]">{r.ua}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
