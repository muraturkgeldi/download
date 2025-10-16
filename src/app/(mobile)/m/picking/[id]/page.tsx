"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useRouter } from "next/navigation";

export default function PickingDetail({ params }:{ params:{ id:string } }){
  const [t,setT]=useState<any>(null); const [qty,setQty]=useState<string>(""); const r=useRouter();
  useEffect(()=>{(async()=>{ const s=await getDoc(doc(db,"picking_tasks", params.id)); setT({id:s.id, ...(s.data() as any)}); })();},[params.id]);

  async function complete(){
    const call = httpsCallable(getFunctions(), "completePickingTask");
    await call({ taskId: params.id, pickedQty: Number(qty||t.qty) });
    r.replace("/m/tasks");
  }

  if (!t) return <div className="p-4">Yükleniyor…</div>;
  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-3">
      <div className="text-lg font-semibold">{t.code}</div>
      <div className="text-sm">SKU: {t.sku} • İstenen: {t.qty}</div>
      <div className="text-sm">From: {t.from}</div>
      <input value={qty} onChange={e=>setQty(e.target.value)} placeholder={`Toplanan (${t.qty})`}
             className="w-full bg-white/10 px-3 py-2 rounded" inputMode="numeric" />
      <button onClick={complete} className="w-full py-3 rounded bg-emerald-600">Tamamla</button>
    </div>
  );
}
