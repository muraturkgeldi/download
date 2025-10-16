"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { app } from "@/lib/firebase/config";

export default function ContainerOps(){
  const [cid,setCid]=useState(""); const [from,setFrom]=useState("RCV"); const [to,setTo]=useState("A01-01");
  async function move(){
    const call = httpsCallable(getFunctions(app),"moveContainer");
    const r:any = await call({ containerId: cid.trim().toUpperCase(), from: from.trim().toUpperCase(), to: to.trim().toUpperCase() });
    alert(`Taşındı, toplam qty: ${r.data.moved}`);
  }
  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Konteyner İşlemleri</div>
      <div className="flex items-center gap-2">
        <input value={cid} onChange={e=>setCid(e.target.value)} placeholder="Container ID tara" className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={v=>setCid(v.toUpperCase())}/>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input value={from} onChange={e=>setFrom(e.target.value)} placeholder="From LOC" className="px-3 py-2 rounded bg-white/10"/>
        <input value={to}   onChange={e=>setTo(e.target.value)}   placeholder="To LOC"   className="px-3 py-2 rounded bg-white/10"/>
      </div>
      <button onClick={move} className="px-3 py-2 rounded bg-emerald-600">Tüm Konteyneri Taşı</button>
    </div>
  );
}
