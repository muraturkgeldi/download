"use client";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

type Row={id:string; sessionId:string; loc:string; sku:string; sysQty:number; countA:number; countB:number; diff:number; resolved:boolean};

async function adjust(id:string){
  const r = await fetch("/api/cc/adjust", { method:"POST", body: JSON.stringify({ discrepancyId:id }) });
  const j = await r.json(); if (!j.ok) return alert("Hata");
  // you might want to refresh the list after this
}

export default function Mismatch(){
  const [rows,setRows]=useState<Row[]>([]);
  const [onlyOpen,setOnlyOpen]=useState(true);

  async function load(){
    const qref = onlyOpen
      ? query(collection(db,"cc_discrepancies"), where("resolved","==", false))
      : query(collection(db,"cc_discrepancies"));
    const s = await getDocs(qref);
    setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})));
  }
  useEffect(()=>{ load(); },[onlyOpen]);

  async function exportCsv(){
    const header = "id,sessionId,loc,sku,sysQty,countA,countB,diff,resolved\n";
    const body = rows.map(r=> `${r.id},${r.sessionId},${r.loc},${r.sku},${r.sysQty},${r.countA},${r.countB},${r.diff},${r.resolved}`).join("\n");
    const blob = new Blob([header+body],{type:"text/csv"}); const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download="cc_mismatch.csv"; a.click(); URL.revokeObjectURL(url);
  }

  async function handleAdjust(id: string) {
    await adjust(id);
    load(); // Refresh the list
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="flex items-center gap-3">
        <div className="text-lg font-semibold">Cycle Count — Mismatch</div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={onlyOpen} onChange={()=>setOnlyOpen(v=>!v)} />
          Sadece açıklar
        </label>
        <button onClick={exportCsv} className="px-3 py-2 rounded bg-white/10">CSV Dışa Aktar</button>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5">
          <tr>
            <th className="px-2 py-1 text-left">Loc</th><th>SKU</th><th>Sys</th><th>A</th><th>B</th><th>Diff</th><th>Durum</th><th></th>
          </tr>
          </thead>
          <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10">
              <td className="px-2 py-1">{r.loc}</td>
              <td className="text-center">{r.sku}</td>
              <td className="text-center">{r.sysQty}</td>
              <td className="text-center">{r.countA}</td>
              <td className="text-center">{r.countB}</td>
              <td className={`text-center ${r.diff>0?"text-emerald-400":r.diff<0?"text-rose-400":"opacity-70"}`}>{r.diff}</td>
              <td className="text-center">{r.resolved? "Kapalı":"Açık"}</td>
              <td className="px-2 py-1 text-right">
                {!r.resolved && <button onClick={()=>handleAdjust(r.id)} className="px-2 py-1 rounded bg-emerald-600">Telafi Et</button>}
              </td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
