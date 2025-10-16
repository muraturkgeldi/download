"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export default function Adjust(){
  const [sku,setSku]=useState(""); const [loc,setLoc]=useState("");
  const [qty,setQty]=useState<string>(""); const [reason,setReason]=useState("cycle_count");

  async function save(){
    const call = httpsCallable(getFunctions(app), "stockAdjust");
    await call({ sku: sku.trim().toUpperCase(), loc: loc.trim().toUpperCase(), qty: Number(qty||0), reason });
    alert("Hareket yazıldı");
    setQty("");
  }

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-3">
      <div className="text-lg font-semibold">Giriş/Çıkış Sayımı</div>
      <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU veya barkod" className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="Lokasyon (örn A01)" className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Miktar (+ giriş / - çıkış)" inputMode="numeric"
             className="w-full px-3 py-2 rounded bg-white/10"/>
      <select value={reason} onChange={e=>setReason(e.target.value)} className="w-full px-3 py-2 rounded bg-white/10">
        <option value="cycle_count">Döngüsel sayım</option>
        <option value="damage">Hasar</option>
        <option value="shrinkage">Fire</option>
        <option value="repack">Repack</option>
      </select>
      <button onClick={save} className="w-full py-3 rounded bg-emerald-600">Kaydet</button>
    </div>
  );
}
