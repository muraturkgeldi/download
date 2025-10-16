"use client";
import { httpsCallable, getFunctions } from "firebase/functions";
import { useState } from "react";
import { alertOK, alertBad } from "@/lib/alerts";
import { app } from "@/lib/firebase/config";

export default function CCA(){
  const [sessionId,setSid]=useState(""); const [loc,setLoc]=useState(""); const [sku,setSku]=useState(""); const [qty,setQty]=useState("");
  async function submit(){
    const call=httpsCallable(getFunctions(app),"ccSubmitA");
    try {
        const r:any=await call({ sessionId, loc, sku, qty:Number(qty||0) });
        alertOK(`A sayımı kaydedildi • Sys:${r.data.sysQty}`);
        setSku(""); setQty("");
    } catch (e: any) {
        alertBad(e.message);
    }
  }
  return (
    <div className="p-4 space-y-2 text-sm">
        <div className="text-lg font-semibold">Sayım Adımı (Operatör A)</div>
      <input value={sessionId} onChange={e=>setSid(e.target.value)} placeholder="Session ID" className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="LOC" className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU" className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={qty} onChange={e=>setQty(e.target.value)} inputMode="numeric" placeholder="Qty" className="w-full px-3 py-2 rounded bg-white/10"/>
      <button onClick={submit} className="px-3 py-2 rounded bg-emerald-600">Kaydet (A)</button>
    </div>
  );
}
