"use client";
import { useState } from "react";

export default function Search(){
  const [q,setQ]=useState(""); const [filters,setF]=useState<any>({});
  const [res,setRes]=useState<any|null>(null);
  async function run(){
    const r = await fetch("/api/search", { method:"POST", body: JSON.stringify({ q, filters }) });
    setRes(await r.json());
  }
  return (
    <div className="p-4 grid grid-cols-4 gap-3 text-sm">
      <aside className="col-span-1 space-y-3">
        <div className="font-semibold">Filtreler</div>
        <div>
          <div className="text-xs opacity-70">Kind</div>
          {res?.facets?.kind?.map((f:any)=>(
            <label key={f.key} className="flex items-center gap-2">
              <input type="radio" name="kind" onChange={()=>setF({...filters, kind:f.key})}/>
              <span>{f.key} <span className="opacity-60">({f.doc_count})</span></span>
            </label>
          ))}
        </div>
        <div>
          <div className="text-xs opacity-70">Site</div>
          {res?.facets?.siteId?.map((f:any)=>(
            <label key={f.key} className="flex items-center gap-2">
              <input type="radio" name="siteId" onChange={()=>setF({...filters, siteId:f.key})}/>
              <span>{f.key} <span className="opacity-60">({f.doc_count})</span></span>
            </label>
          ))}
        </div>
      </aside>

      <main className="col-span-3">
        <div className="flex gap-2 mb-2">
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="sku, lot, serial..." className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <button onClick={run} className="px-3 py-2 rounded bg-emerald-600">Ara</button>
        </div>
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Kind</th><th>SKU/LOT/SERIAL</th><th>Loc</th><th>Site</th></tr></thead>
            <tbody>
              {res?.hits?.map((h:any,i:number)=>(
                <tr key={i} className="border-t border-white/10">
                  <td className="px-2 py-1">{h.kind}</td>
                  <td className="text-center">{h.sku||h.lot||h.serial||h.containerId||"—"}</td>
                  <td className="text-center">{h.loc||"—"}</td>
                  <td className="text-center">{h.siteId||"MAIN"}</td>
                </tr>
              )) || <tr><td colSpan={4} className="px-3 py-6 text-center text-white/60">Sonuç yok</td></tr>}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
