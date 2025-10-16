"use client";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";
import { enqueue } from "@/lib/offlineQueue";
import { useOrgSettings } from "@/hooks/useOrgSettings";
import ScanFill from "@/components/ScanFill";

export default function PutawayRun(){
  const [rows,setRows]=useState<any[]>([]);
  const [scan,setScan]=useState("");
  const cfg = useOrgSettings();

  useEffect(()=> onSnapshot(query(collection(db,"putaway_tasks"), where("status","in",["pending","assigned"]), orderBy("createdAt","asc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);
  const next = useMemo(()=> rows.find(r=>r.status!=="done"), [rows]);

  async function claim(id:string){ await enqueue("claimPutawayTask", { taskId:id }); }
  
  async function complete(id:string, qty:number){
    const t = rows.find(r=>r.id===id); if (!t) return;
    const code = scan.trim().toUpperCase();
    if (cfg.enforce.putaway.requireFrom && !code.includes(String(t.from).toUpperCase())) { alert(`FROM tara: ${t.from}`); return; }
    if (cfg.enforce.putaway.requireTo   && !code.includes(String(t.to).toUpperCase()))   { alert(`TO tara: ${t.to}`); return; }
    if (cfg.enforce.putaway.requireSku  && !code.includes(String(t.sku).toUpperCase()))  { alert(`SKU tara: ${t.sku}`); return; }
    const n = Number(prompt("Miktar", String(qty))||"0"); if (n<=0) return;
    await enqueue("completePutawayTask", { taskId:id, doneQty:n });
    setScan("");
  }


  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Putaway (RCV→Raf)</div>

      <div className="flex items-center gap-2">
        <input value={scan} onChange={e=>setScan(e.target.value)} placeholder="LOC / SKU tara"
              className="flex-1 px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={(v)=> setScan(v.toUpperCase()) }/>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>Qty</th><th>From</th><th>To</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td><td className="text-center">{r.qty}</td><td>{r.from}</td><td>{r.to}</td>
                <td className="px-2 py-1 text-right">
                  {r.status==="pending" && <button onClick={()=>claim(r.id)} className="px-2 py-1 rounded bg-amber-700">Al</button>}
                  {r.status!=="done"   && <button onClick={()=>complete(r.id, r.qty)} className="ml-2 px-2 py-1 rounded bg-emerald-600">Tamamla</button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-white/60">Görev yok</td></tr>}
          </tbody>
        </table>
      </div>

      {next && <Hint r={next} />}
    </div>
  );
}
function Hint({ r }:{ r:any }){
  return <div className="text-xs text-white/70">Sıradaki: {r.from} → {r.to} • {r.sku} x {r.qty}</div>;
}
