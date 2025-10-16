"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export default function Inbound(){
  const [sku,setSku]=useState(""); const [loc,setLoc]=useState("");
  const [qty,setQty]=useState(""); const [reason,setReason]=useState("receipt");

  async function save(){
    const call = httpsCallable(getFunctions(app), "stockAdjust");
    await call({ sku:sku.trim().toUpperCase(), loc:loc.trim().toUpperCase(), qty:Number(qty||0), reason });
    setQty(""); alert("Giriş yazıldı");
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Stok Giriş</div>
      <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU"
             className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="Lokasyon"
             className="w-full px-3 py-2 rounded bg-white/10"/>
      <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Miktar"
             inputMode="numeric" className="w-full px-3 py-2 rounded bg-white/10"/>
      <select value={reason} onChange={e=>setReason(e.target.value)}
              className="w-full px-3 py-2 rounded bg-white/10">
        <option value="receipt">Kabul</option>
        <option value="rework_in">Rework Girişi</option>
        <option value="count_adjust_in">Sayım Artı</option>
      </select>
      <button onClick={save} className="w-full py-3 rounded bg-emerald-600">Kaydet</button>
    </div>
  );
}
