"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { compareLoc } from "@/lib/locationOrder";

export default function WaveBuilder(){
  const [reqs,setReqs]=useState<any[]>([]);
  const [mode,setMode]=useState<"batch"|"zone">("batch");
  const [autoAssign,setAutoAssign]=useState(true);

  useEffect(()=>{(async()=>{
    const r=await getDocs(collection(db,"requests"));
    setReqs(r.docs.map(d=>({id:d.id,...(d.data() as any)})));
  })();},[]);

  const lines = useMemo(()=> {
    const arr:any[]=[]; reqs.forEach(r=> (r.lines||[]).forEach((l:any)=> arr.push({ reqId:r.id, req:r.code, sku:l.sku, qty:Number(l.qty||0), from:l.from })));
    return arr;
  },[reqs]);

  const planned:any = useMemo(()=>{
    if (mode==="batch"){
      const m=new Map<string,{sku:string;qty:number;from?:string}>();
      lines.forEach(l=>{ const k=l.sku; const cur=m.get(k)||{sku:l.sku,qty:0,from:l.from}; cur.qty+=l.qty; cur.from=cur.from||l.from; m.set(k,cur); });
      return Array.from(m.values()).sort((a,b)=>compareLoc(a.from,b.from));
    } else {
      const by:Record<string,any[]> = {};
      lines.forEach(l=>{ const z=String(l.from||"Z").match(/^([A-Z]+)/)?.[1]||"Z"; (by[z]=by[z]||[]).push(l); });
      Object.values(by).forEach(arr=>arr.sort((a,b)=>compareLoc(a.from,b.from)));
      return by;
    }
  },[lines,mode]);

  async function createWave(){
    const wRef = await addDoc(collection(db,"waves"), { mode, createdAt:new Date().toISOString() });
    if (mode==="batch"){
      for (const p of (planned as any[])) {
        await addDoc(collection(db,"picking_tasks"), {
          code:`W${wRef.id.slice(0,6)}-${p.sku}`, sku:p.sku, qty:p.qty, from:p.from||null,
          status:"pending", date:new Date().toISOString().slice(0,10), waveId:wRef.id,
          assignedTo: autoAssign ? null : null
        });
      }
    } else {
      for (const [zone, arr] of Object.entries(planned as Record<string,any[]>)) {
        for (const l of arr) {
          await addDoc(collection(db,"picking_tasks"), {
            code:`W${zone}-${wRef.id.slice(0,4)}`, sku:l.sku, qty:l.qty, from:l.from||null,
            status:"pending", date:new Date().toISOString().slice(0,10), waveId:wRef.id, zone
          });
        }
      }
    }
    alert("Wave oluşturuldu.");
  }

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="font-medium">Wave Builder</div>
      <div className="flex items-center gap-2">
        <select value={mode} onChange={e=>setMode(e.target.value as any)} className="bg-white/5 border border-white/10 rounded px-2 py-1">
          <option value="batch">Batch (SKU birleştir)</option>
          <option value="zone">Zone (koridora göre)</option>
        </select>
        <label className="text-xs flex items-center gap-2">
          <input type="checkbox" checked={autoAssign} onChange={e=>setAutoAssign(e.target.checked)}/>
          Otomatik atama (boşta kalsın; mobil “Görev Al” ile çekilir)
        </label>
        <button onClick={createWave} className="ml-auto px-3 py-2 rounded bg-amber-700">Wave Oluştur</button>
      </div>
      <div className="rounded-2xl border border-white/10 p-2 max-h-[65vh] overflow-auto">
        <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(planned,null,2)}</pre>
      </div>
    </div>
  );
}
