"use client";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";
import { enqueue } from "@/lib/offlineQueue";
import ScanFill from "@/components/ScanFill";
import { useOrgSettings } from "@/hooks/useOrgSettings";
import TaskChecklist from "@/components/TaskChecklist";

type T = { id:string; sku:string; qty:number; from?:string; status:"pending"|"assigned"|"done"; order?:number; waveId:string; };

export default function WaveRun({ params }:{ params:{ waveId:string } }){
  const wid = params.waveId;
  const [rows,setRows]=useState<T[]>([]);
  const [scan,setScan]=useState("");
  const [stage,setStage]=useState("STAGE");
  const cfg = useOrgSettings();
  const [ready,setReady]=useState(true);


  useEffect(()=> onSnapshot(
    query(collection(db,"picking_tasks"), where("waveId","==", wid), orderBy("order","asc")),
    s=> setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })) as T[])
  ),[wid]);

  const next = useMemo(()=> rows.find(r=>r.status!=="done"), [rows]);

  async function claim(t:T){ await enqueue("claimPickingTask", { taskId: t.id }); }

  async function complete(t:T){
    const code = scan.trim().toUpperCase();
    if (cfg.enforce.picking.locFirst){
      if (!code.includes(String(t.from||"").toUpperCase())) { alert(`Önce lokasyon tara: ${t.from}`); return; }
    }
    if (cfg.enforce.picking.requireSku){
      const skuOk = code.includes(String(t.sku).toUpperCase());
      if (!skuOk) { alert(`SKU doğrula: ${t.sku}`); return; }
    }
    const n = Number(prompt("Tamamlanan miktar", String(t.qty))||"0"); if (n<=0) return;
    await enqueue("completePickingTask", { taskId: t.id, doneQty:n, stageLoc: stage.trim().toUpperCase() });
    setScan("");
  }

  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Wave: {wid}</div>

      <div className="flex items-center gap-2">
        <input value={stage} onChange={e=>setStage(e.target.value)} placeholder="Stage loc" className="px-3 py-2 rounded bg-white/10"/>
        <div className="flex-1 flex items-center gap-2">
          <input value={scan} onChange={e=>setScan(e.target.value)} placeholder="LOC veya SKU tara" className="w-full px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=> setScan(v.toUpperCase()) }/>
        </div>
      </div>

      <TaskChecklist keyName="pickingComplete" onReadyChange={setReady} />

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5">
            <tr><th className="px-2 py-1 text-left">Sıra</th><th>From</th><th>SKU</th><th>Qty</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map(t=>(
              <tr key={t.id} className={`border-t border-white/10 ${t.status==="done"?"opacity-40":""}`}>
                <td className="px-2 py-1">{t.order || "-"}</td>
                <td>{t.from || "-"}</td>
                <td>{t.sku}</td>
                <td className="text-center">{t.qty}</td>
                <td className="px-2 py-1 text-right">
                  {t.status==="pending"   && <button onClick={()=>claim(t)} className="px-2 py-1 rounded bg-amber-700">Al</button>}
                  {t.status!=="done"       && <button onClick={()=>complete(t)} disabled={!ready} className="ml-2 px-2 py-1 rounded bg-emerald-600 disabled:opacity-50">Tamamla</button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-white/60">Görev yok</td></tr>}
          </tbody>
        </table>
      </div>

      {next && <div className="text-xs text-white/70">Sıradaki: {next.from} → {next.sku} • {next.qty}</div>}
    </div>
  );
}
