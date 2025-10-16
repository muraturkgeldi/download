"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";
import ScanFill from "@/components/ScanFill";

export default function Transfer(){
  const [sku,setSku]=useState(""); const [from,setFrom]=useState(""); const [to,setTo]=useState(""); const [qty,setQty]=useState("");

  async function go(){
    const call = httpsCallable(getFunctions(app), "stockTransfer");
    await call({ sku: sku.trim().toUpperCase(), from: from.trim().toUpperCase(), to: to.trim().toUpperCase(), qty: Number(qty||0) });
    setQty(""); alert("Transfer yazıldı");
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Lokasyon Transfer</div>
      <div className="flex gap-2 items-center">
        <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU" className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={(v)=> setSku(v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
      </div>
      <div className="flex gap-2 items-center">
        <input value={from} onChange={e=>setFrom(e.target.value)} placeholder="FROM" className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={(v)=> setFrom(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
      </div>
      <div className="flex gap-2 items-center">
        <input value={to} onChange={e=>setTo(e.target.value)} placeholder="TO" className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={(v)=> setTo(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
      </div>
      <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Miktar" inputMode="numeric" className="w-full px-3 py-2 rounded bg-white/10"/>
      <button onClick={go} className="w-full py-3 rounded bg-emerald-600">Aktar</button>
    </div>
  );
}
