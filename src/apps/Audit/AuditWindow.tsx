"use client";
import { collection, onSnapshot, orderBy, query, limit } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function AuditWindow(){
  const [rows, setRows] = useState<any[]>([]);
  useEffect(()=>{
    const q = query(collection(db,"task_audit"), orderBy("at","desc"), limit(500));
    return onSnapshot(q, s => setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))));
  },[]);
  return (
    <div className="w-full h-full p-3 text-sm">
      <div className="font-medium mb-2">Audit Trail (son 500)</div>
      <div className="max-h-[80vh] overflow-auto rounded-2xl border border-white/10">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th>Zaman</th><th>Tip</th><th>Aksiyon</th><th>Task</th><th>Kullanıcı</th><th>Veri</th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.at?.toDate?.() ? r.at.toDate().toLocaleString() : String(r.at)}</td>
                <td className="px-2">{r.type}</td>
                <td className="px-2">{r.action}</td>
                <td className="px-2">{r.taskId || "-"}</td>
                <td className="px-2">{r.by || "-"}</td>
                <td className="px-2 truncate max-w-[360px]">{JSON.stringify(r.data)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
