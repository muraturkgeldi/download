"use client";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { app } from "@/lib/firebase/config";

export default function CountRun(){
  const { sessionId } = useParams() as { sessionId:string };
  const [rows,setRows]=useState<any[]>([]);
  const [scan,setScan]=useState(""); const [qty,setQty]=useState("0");

  useEffect(()=> onSnapshot(
    query(collection(db,"count_tasks"), where("sessionId","==", sessionId), where("status","in",["pending","assigned"]), orderBy("createdAt","asc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))
  ),[sessionId]);

  const next = useMemo(()=> rows[0], [rows]);

  async function claim(r:any){
    const call = httpsCallable(getFunctions(app),"claimCountTask"); await call({ taskId:r.id });
  }
  async function complete(r:any){
    const call = httpsCallable(getFunctions(app),"completeCountTask");
    const counted = Number(qty||0);
    const payload:any = { taskId:r.id, counted };
    if (r.blind){ payload.sku = (scan||"").trim().toUpperCase(); if (!payload.sku) return alert("SKU tara"); }
    await call(payload);
    setQty("0"); setScan("");
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Cycle Count</div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <input value={scan} onChange={e=>setScan(e.target.value)} placeholder="SKU tara (blind için)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setScan(v.toUpperCase())}/>
        </div>
        <input value={qty} onChange={e=>setQty(e.target.value)} inputMode="numeric" placeholder="Counted"
               className="px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">LOC</th><th>SKU</th><th>Blind</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.loc||"—"}</td>
                <td className="text-center">{r.sku||"—"}</td>
                <td className="text-center">{r.blind?"✓":"—"}</td>
                <td className="px-2 py-1 text-right">
                  {r.status==="pending"  && <button onClick={()=>claim(r)} className="px-2 py-1 rounded bg-amber-700">Al</button>}
                  {r.status!=="done"     && <button onClick={()=>complete(r)} className="ml-2 px-2 py-1 rounded bg-emerald-600">Tamamla</button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-white/60">Görev yok</td></tr>}
          </tbody>
        </table>
      </div>

      {next && <div className="text-xs text-white/70">Sıradaki: {next.loc} • {next.sku||"—"}</div>}
    </div>
  );
}
