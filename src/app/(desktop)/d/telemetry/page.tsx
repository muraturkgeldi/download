"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";

export default function Telemetry(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"telemetry_flags"), s=>{
    setRows(s.docs.map(d=> ({ id:d.id, ...(d.data() as any) })));
  }),[]);
  const byFeat = useMemo(()=>{
    const m:Record<string,number>={}; rows.forEach(r=> m[r.feature]=(m[r.feature]||0)+1); return m;
  },[rows]);
  return (
    <div className="p-4 text-sm space-y-4">
      <div className="text-xl font-semibold">Rollout Telemetry</div>
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(byFeat).map(([k,v])=>(
          <div key={k} className="rounded-2xl border border-white/10 p-3">
            <div className="font-medium">{k}</div>
            <div className={`text-xs mt-1 ${v>5?"text-rose-300": v>2?"text-amber-300":"text-emerald-300"}`}>Hata: {v}</div>
          </div>
        ))}
      </div>
      <ErrorTimeline rows={rows}/>
    </div>
  );
}

function ErrorTimeline({ rows }:{rows:any[]}){
  // 60 dakikalık kova grafiği (5 dk bucket)
  const now=Date.now(), step=5*60*1000, buckets:Array<{t:number,c:number}>=[];
  for(let t=now-60*60*1000; t<=now; t+=step) buckets.push({ t, c:0 });
  rows.forEach(r=>{ const tt=new Date(r.ts.seconds? r.ts.toDate(): r.ts).getTime(); const idx=Math.floor((tt-(now-60*60*1000))/step); if(idx>=0&&idx<buckets.length) buckets[idx].c++; });
  return (
    <div className="rounded-2xl border border-white/10 p-3">
      <div className="font-medium mb-2">Son 60dk Hata</div>
      <div className="flex items-end gap-1 h-24">
        {buckets.map((b,i)=> <div key={i} title={new Date(b.t).toLocaleTimeString()} className="w-2 bg-white/20" style={{ height: `${Math.min(100, b.c*20)}%`}}/>)}
      </div>
    </div>
  );
}
