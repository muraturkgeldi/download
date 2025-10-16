"use client";
import { httpsCallable, getFunctions } from "firebase/functions";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, onSnapshot } from "firebase/firestore";
import { app } from "@/lib/firebase/config";


export default function WoDetail({ params }:{ params:{ id:string } }){
  const id=params.id; const [wo,setWo]=useState<any>(null);
  useEffect(()=> onSnapshot(doc(db,"work_orders",id), s=> setWo({ id:s.id, ...(s.data() as any) })),[id]);

  async function complete(good:number, scrap:number){
    const fn = httpsCallable(getFunctions(app), "completeStep");
    await fn({ woId:id, goodQty: good, scrapQty: scrap });
  }
  if(!wo) return null;
  const step = wo.steps?.[wo.currentIndex];
  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">WO {wo.id} — {wo.status}</div>
      <div className="rounded-xl border border-white/10 p-3">
        <div>Adım: {step?.name || "Bitti"}</div>
        {step && (
          <div className="flex gap-2 mt-2">
            <input id="good" type="number" placeholder="Üretim qty" className="px-3 py-2 rounded bg-white/10"/>
            <input id="scrap" type="number" placeholder="Hurda qty" className="px-3 py-2 rounded bg-white/10"/>
            <button onClick={()=>{
              const g=Number((document.getElementById("good") as HTMLInputElement).value||0);
              const s=Number((document.getElementById("scrap") as HTMLInputElement).value||0);
              complete(g,s);
            }} className="px-3 py-2 rounded bg-emerald-700">Adımı Bitir</button>
          </div>
        )}
      </div>
    </div>
  );
}
