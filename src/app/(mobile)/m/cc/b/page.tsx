
"use client";
import { httpsCallable, getFunctions } from "firebase/functions";
import { useState } from "react";
import { alertOK, alertBad } from "@/lib/alerts";
import { app } from "@/lib/firebase/config";

export default function CCB(){
  const [entryId,setEid]=useState(""); const [qtyB,setQtyB]=useState("");
  async function verify(){
    try {
        const call=httpsCallable(getFunctions(app),"ccVerifyB");
        const r:any=await call({ entryId, qtyB:Number(qtyB||0) });
        if(r.data.agree){ alertOK("Doğrulandı"); } else { alertBad(`Fark: ${r.data.diff}`); }
    } catch (e: any) {
        alertBad(e.message);
    }
  }
  return (
    <div className="p-4 space-y-2 text-sm">
      <div className="text-lg font-semibold">Sayım Doğrulama (Operatör B)</div>
      <input value={entryId} onChange={e=>setEid(e.target.value)} placeholder="Entry ID" className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={qtyB} onChange={e=>setQtyB(e.target.value)} inputMode="numeric" placeholder="Qty (B)" className="w-full px-3 py-2 rounded bg-white/10"/>
      <button onClick={verify} className="px-3 py-2 rounded bg-amber-600">Doğrula (B)</button>
    </div>
  );
}
