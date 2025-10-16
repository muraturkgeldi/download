"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function MRList(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"material_requests"), orderBy("code","desc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))
  ),[]);
  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Malzeme Talepleri</div>
      <div className="rounded-2xl border border-white/10 divide-y divide-white/10">
        {rows.map(r=>(
          <Link key={r.id} href={`/m/mr/${r.id}`} className="block px-3 py-2 text-sm">
            <div className="font-medium">{r.code}</div>
            <div className="text-white/60">Durum: {r.status||"open"} • Satır: {(r.lines||[]).length}</div>
          </Link>
        ))}
        {!rows.length && <div className="px-3 py-6 text-sm text-white/60">Talep yok</div>}
      </div>
    </div>
  );
}
