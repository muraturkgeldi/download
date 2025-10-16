"use client";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { useKeymap } from "@/hooks/useKeymap";
import { app } from "@/lib/firebase/config";

export default function WORun(){
  const { woId } = useParams() as { woId:string };
  const [ops,setOps]=useState<any[]>([]);
  const [sku,setSku]=useState(""); const [qty,setQty]=useState("1");
  const [toLoc,setToLoc]=useState("RESERVE"); const [fromLoc,setFromLoc]=useState("RESERVE");
  const [mode,setMode]=useState<"issue"|"complete">("issue");

  useEffect(()=> onSnapshot(query(collection(db,"wo_ops"), where("woId","==", woId), orderBy("seq","asc")),
    s=> setOps(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[woId]);

  const current = useMemo(()=> ops.find(o=>o.status!=="done") || ops[0], [ops]);

  async function doIssue(){
    const call = httpsCallable(getFunctions(app),"issueToOp");
    await call({ opId: current.id, items:[{ sku: sku.toUpperCase(), qty: Number(qty||0), fromLoc }] });
    setSku(""); setQty("1");
  }
  async function doComplete(){
    const call = httpsCallable(getFunctions(app),"completeOp");
    await call({ opId: current.id, yields:[{ sku: sku.toUpperCase(), qty: Number(qty||0), toLoc }] });
    setSku(""); setQty("1");
  }
  
  const handleAction = () => {
    if (mode === "issue") doIssue(); else doComplete();
  };

  useKeymap((cmd)=>{
    if (cmd === "submit") handleAction();
  });


  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">WO: {woId}</div>
      <div className="text-xs opacity-70">Aktif OP: {current? `${current.seq} ${current.code} ${current.name}` : "—"}</div>

      <div className="grid grid-cols-2 gap-2">
        <select value={mode} onChange={e=>setMode(e.target.value as any)} className="px-3 py-2 rounded bg-white/10">
          <option value="issue">Issue (RESERVE → WIP)</option>
          <option value="complete">Complete (WIP → OUT)</option>
        </select>
        {mode==="issue" ? (
          <input value={fromLoc} onChange={e=>setFromLoc(e.target.value)} placeholder="From" className="px-3 py-2 rounded bg-white/10"/>
        ) : (
          <input value={toLoc} onChange={e=>setToLoc(e.target.value)} placeholder="To" className="px-3 py-2 rounded bg-white/10"/>
        )}

        <div className="flex items-center gap-2">
          <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU tara" className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={v=>setSku(v.toUpperCase())}/>
        </div>
        <input value={qty} onChange={e=>setQty(e.target.value)} inputMode="numeric" placeholder="Qty" className="px-3 py-2 rounded bg-white/10"/>

        <button onClick={handleAction} className="col-span-2 px-3 py-2 rounded bg-emerald-600">
          {mode==="issue"? "ISSUE": "COMPLETE"}
        </button>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Seq</th><th>Kod</th><th>Ad</th><th>Durum</th></tr></thead>
          <tbody>
            {ops.map(o=>(
              <tr key={o.id} className="border-t border-white/10">
                <td className="px-2 py-1">{o.seq}</td><td className="text-center">{o.code}</td><td>{o.name}</td>
                <td className="text-center">{o.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
