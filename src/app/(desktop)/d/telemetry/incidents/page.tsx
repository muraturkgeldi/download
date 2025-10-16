
"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
export default function Incidents(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"incidents"), orderBy("at","desc")), s=> setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Telemetri Olayları</div>
      {rows.map(r=>(
        <div key={r.id} className="rounded-xl border border-white/10 p-3">
          <div className="text-xs">Forklift: <b>{r.forkId}</b> • Tür: <b>{r.kind}</b></div>
          <div className="text-[11px] opacity-70">v1={r.v1?.toFixed?.(2)} m/s → v2={r.v2?.toFixed?.(2)} m/s • a={r.a?.toFixed?.(2)} m/s²</div>
        </div>
      ))}
    </div>
  );
}
