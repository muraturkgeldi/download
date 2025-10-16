
"use client";
import { collectionGroup, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function TrainingAdmin(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collectionGroup(db,"runs"), s=>{
    setRows(s.docs.map(d=>({ id:d.id, uid: d.ref.parent.parent?.id, ...(d.data() as any)})));
  }),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Eğitim İlerleme</div>
      <table className="w-full text-xs">
        <thead className="bg-white/5"><tr><th className="text-left px-2 py-1">Kullanıcı</th><th>Senaryo</th><th>Adım</th><th>Durum</th></tr></thead>
        <tbody>
          {rows.map(r=>(
            <tr key={`${r.uid}_${r.id}`} className="border-t border-white/10">
              <td className="px-2 py-1">{r.uid}</td>
              <td className="text-center">{r.id}</td>
              <td className="text-center">{r.idx}</td>
              <td className="text-center">{r.done ? "✅" : "…"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
