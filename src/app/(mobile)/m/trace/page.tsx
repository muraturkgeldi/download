"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { app } from "@/lib/firebase/config";

export default function TracePage(){
  const [serial,setSerial]=useState(""); const [lot,setLot]=useState(""); const [sku,setSku]=useState("");
  const [res,setRes]=useState<any>(null);

  async function run(){
    const call = httpsCallable(getFunctions(app),"traceSerialOrLot");
    const r:any = await call({ serial: serial||null, lot: lot||null, sku: sku||null });
    setRes(r.data);
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">İz Sür (Seri / Lot)</div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <input value={serial} onChange={e=>setSerial(e.target.value)} placeholder="SERIAL tara" className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setSerial(v.toUpperCase())}/>
        </div>
        <input value={lot} onChange={e=>setLot(e.target.value)} placeholder="LOT" className="px-3 py-2 rounded bg-white/10"/>
        <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU (lot ile zorunlu)" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={run} className="px-3 py-2 rounded bg-emerald-600">Sorgula</button>
      </div>

      {res && (
        <div className="rounded-2xl border border-white/10 overflow-hidden text-xs">
          <div className="bg-white/5 px-2 py-1">Sonuç: {res.type}</div>
          <div className="p-2 space-y-2">
            {res.index && <div>Index: {JSON.stringify(res.index)}</div>}
            {res.balances && <div>Balances: {JSON.stringify(res.balances)}</div>}
            <div className="opacity-80">History (son 50–100):</div>
            <div className="max-h-72 overflow-auto">
              {res.history?.map((h:any,i:number)=>(
                <div key={i} className="border-t border-white/10 py-1">
                  {h.at?.toDate?.() ? h.at.toDate().toLocaleString() : String(h.at)} • {h.source} • {h.loc} • {h.qty}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
