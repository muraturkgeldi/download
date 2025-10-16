
"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Violations(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"violations"), orderBy("at","desc")), s=> setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Hız İhlalleri</div>
      <table className="w-full text-xs">
        <thead className="bg-white/5"><tr><th>Zaman</th><th>Fork</th><th>Bölge</th><th>Limit</th><th>Hız</th></tr></thead>
        <tbody>{rows.map(r=>(
          <tr key={r.id} className="border-t border-white/10 text-center">
            <td>{r.at?.toDate?.()?.toLocaleString?.()}</td>
            <td>{r.forkId}</td><td>{r.zone}</td><td>{r.limit} km/s</td><td>{r.speed?.toFixed?.(1)} km/s</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
