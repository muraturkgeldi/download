"use client";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { enqueue } from "@/lib/offlineQueue";
import { useEffect, useMemo, useState } from "react";
import ScanFill from "@/components/ScanFill";

export default function QCPage(){
  const [rows,setRows]=useState<any[]>([]);
  const [scan,setScan]=useState(""); const [toLoc,setToLoc]=useState("RESERVE"); const [scrapLoc,setScrapLoc]=useState("SCRAP");
  useEffect(()=> onSnapshot(query(collection(db,"qc_tasks"), where("status","in",["pending","assigned"]), orderBy("createdAt","asc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);
  const next = useMemo(()=> rows.find(r=>r.status!=="done"), [rows]);

  async function approve(r:any){
    const n = Number(prompt("Onay miktarı", String(r.qty))||"0"); if (n<=0) return;
    await enqueue("completeQCTask", { taskId:r.id, decision:"restock", toLoc: toLoc.trim().toUpperCase(), qty:n });
  }
  async function reject(r:any){
    const n = Number(prompt("Red miktarı", String(r.qty))||"0"); if (n<=0) return;
    await enqueue("completeQCTask", { taskId:r.id, decision:"scrap", scrapLoc: scrapLoc.trim().toUpperCase(), qty:n });
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">RTV / QC</div>
      <div className="flex items-center gap-2">
        <input value={scan} onChange={e=>setScan(e.target.value)} placeholder="LOC veya SKU tara" className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={(v)=> setScan(v.toUpperCase()) }/>
        <input value={toLoc} onChange={e=>setToLoc(e.target.value)} placeholder="Restock TO" className="px-3 py-2 rounded bg-white/10"/>
        <input value={scrapLoc} onChange={e=>setScrapLoc(e.target.value)} placeholder="Scrap TO" className="px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>Qty</th><th>From</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td><td className="text-center">{r.qty}</td><td>{r.from||"RTV"}</td>
                <td className="px-2 py-1 text-right">
                  <button onClick={()=>approve(r)} className="px-2 py-1 rounded bg-emerald-600">Restock</button>
                  <button onClick={()=>reject(r)}  className="ml-2 px-2 py-1 rounded bg-rose-700">Scrap</button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-white/60">Görev yok</td></tr>}
          </tbody>
        </table>
      </div>

      {next && <div className="text-xs text-white/70">Sıradaki: {next.sku} • {next.qty} • {next.from||"RTV"}</div>}
    </div>
  );
}
