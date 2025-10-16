"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Alerts(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"security_alerts"), orderBy("at","desc")), s=> setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Güvenlik Uyarıları</div>
      <div className="space-y-2">
        {rows.map(r=>(
          <div key={r.id} className="rounded-xl border border-white/10 p-3">
            <div className="font-medium">{r.kind}</div>
            <div className="text-xs opacity-80">Kullanıcı: {r.uid}</div>
            <pre className="text-[11px] bg-white/5 p-2 rounded mt-2 overflow-auto">{JSON.stringify(r.detail,null,2)}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
