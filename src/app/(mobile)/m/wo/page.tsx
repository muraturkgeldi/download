"use client";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function WOList(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(
    query(collection(db,"work_orders"), where("status","in",["open","in_progress","hold"]), orderBy("createdAt","desc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))
  ),[]);
  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Üretim Emirleri</div>
      <div className="rounded-2xl border border-white/10 divide-y divide-white/10">
        {rows.map(r=>(
          <div key={r.id} className="px-3 py-2 text-sm">
            <div className="font-medium">{r.code} • {r.sku}</div>
            <div className="text-white/60">Durum: {r.status} • Qty: {r.fgQty}</div>
            <div className="mt-1">
              <Link href={`/m/wo/run/${r.id}`} className="text-xs underline">Detay</Link>
              <Link href={`/m/wo/fast/${r.id}`} className="ml-2 text-xs underline text-amber-400">Turbo</Link>
            </div>
          </div>
        ))}
        {!rows.length && <div className="px-3 py-6 text-sm text-white/60">Açık WO yok</div>}
      </div>
    </div>
  );
}
