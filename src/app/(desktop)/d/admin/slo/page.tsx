"use client";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function SLO(){
  const [pa,setPa]=useState<any|null>(null);
  useEffect(()=> onSnapshot(doc(db,"slo_rollup","putaway"), s=> setPa(s.data()||null)),[]);
  return (
    <div className="p-4 space-y-2 text-sm">
      <div className="text-lg font-semibold">SLO — Putaway</div>
      <div className={`rounded-xl p-3 ${ (pa?.rate??1) >= 0.95 ? "bg-emerald-900/30" : "bg-rose-900/30"}`}>
        Başarı Oranı: <b>{((pa?.rate??1)*100).toFixed(1)}%</b> — Toplam: {pa?.total??0}, Uyan: {pa?.ok??0}
      </div>
    </div>
  );
}
