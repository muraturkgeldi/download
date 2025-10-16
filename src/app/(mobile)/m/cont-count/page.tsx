"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { enqueue } from "@/lib/offlineQueue";
import { app } from "@/lib/firebase/config";

export default function ContCount(){
  const [cid,setCid]=useState(""); const [sku,setSku]=useState(""); const [qty,setQty]=useState("1");

  async function add(){
    if (!cid || !sku) return alert("Container/SKU");
    await enqueue("postContainerCount", {
      containerId: cid.trim().toUpperCase(),
      sku: sku.trim().toUpperCase(),
      countedQty: Number(qty||0)
    });
    setSku(""); setQty("1");
  }
  async function finalize(){
    if (!cid) return;
    const call = httpsCallable(getFunctions(app),"finalizeContainerCount");
    await call({ containerId: cid.trim().toUpperCase() });
    alert("Finalize edildi");
  }

  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Konteyner İçi Sayım</div>

      <div className="flex items-center gap-2">
        <input value={cid} onChange={e=>setCid(e.target.value)} placeholder="Container ID tara"
               className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={v=>setCid(v.toUpperCase())}/>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU tara"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={v=>setSku(v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Counted" inputMode="numeric"
               className="px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={add} className="px-3 py-2 rounded bg-white/10">Satır Ekle</button>
        <button onClick={finalize} className="px-3 py-2 rounded bg-emerald-600">Finalize + Post</button>
      </div>
    </div>
  );
}
