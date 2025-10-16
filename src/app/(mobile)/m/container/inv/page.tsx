"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { app } from "@/lib/firebase/config";

export default function ContainerInv(){
  const [cid,setCid]=useState(""); const [rows,setRows]=useState<any[]|null>(null);
  const [lastLoc,setLastLoc]=useState<string|null>(null);

  async function load(){
    const call = httpsCallable(getFunctions(app),"containerInventory");
    const r:any = await call({ containerId: cid.trim().toUpperCase() });
    setRows(r.data.items); setLastLoc(r.data.lastLoc||null);
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Konteyner Envanteri</div>
      <div className="flex items-center gap-2">
        <input value={cid} onChange={e=>setCid(e.target.value)} placeholder="Container ID tara"
               className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={v=>setCid(v.toUpperCase())}/>
        <button onClick={load} className="px-3 py-2 rounded bg-white/10">Göster</button>
      </div>

      {lastLoc && <div className="text-xs text-white/70">Son konum: {lastLoc}</div>}

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>LOC</th><th>QTY</th></tr></thead>
          <tbody>
            {rows?.length ? rows.map((r,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td><td className="text-center">{r.loc}</td><td className="text-center">{r.qty}</td>
              </tr>
            )) : <tr><td colSpan={3} className="px-2 py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
