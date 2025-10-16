"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";
import FloorHeat from "./FloorHeat";

type Job = { id:string; createdAt:any; status:string; printerPool:string; printerName?:string; attempts?:number };
type Printer = { id:string; name:string; pool:string; down?:boolean; lastSeen?:number };

function Badge({k,v}:{k:string;v:number}){
  const c = k==="failed"?"bg-rose-700": k==="queued"?"bg-amber-700": k==="done"?"bg-emerald-700":"bg-white/10";
  return <div className={`px-2 py-1 rounded ${c}`}>{k}: {v||0}</div>;
}

function Heat({ printers, jobs }:{ printers:any[]; jobs:any[] }){
  const since = Date.now()-60*60*1000;
  const stat = printers.map(p=>{
    const my = jobs.filter(j=> j.printerName===p.name && j.createdAt.toDate().getTime()>since);
    const done = my.filter(j=> j.status==="done" || j.status==="sent").length;
    const failed = my.filter(j=> j.status==="failed").length;
    const rate = done+failed ? failed/(done+failed) : 0;
    return { p, done, failed, rate };
  });
  return (
    <div className="rounded-2xl border border-white/10 p-3">
      <div className="font-medium mb-2">Yazıcı Performansı (60dk)</div>
      <div className="grid grid-cols-4 gap-2">
        {stat.map(s=>{
          const bg = s.rate>0.2 ? "bg-rose-700" : s.rate>0.05 ? "bg-amber-700" : "bg-emerald-700";
          return (
            <div key={s.p.id} className="rounded-xl p-3 bg-white/5 border border-white/10">
              <div className="flex justify-between text-xs mb-1"><span>{s.p.name}</span><span>{s.p.pool}</span></div>
              <div className={`h-2 rounded ${bg}`} style={{width:`${Math.min(100, s.done)}%`}}/>
              <div className="mt-2 text-[11px] opacity-80">done {s.done} • fail {s.failed} • err {(s.rate*100).toFixed(1)}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Command(){
  const [jobs,setJobs]=useState<Job[]>([]);
  const [printers,setPrinters]=useState<Printer[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"print_jobs"), orderBy("createdAt","desc")), s=>{
    setJobs(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }),[]);
  useEffect(()=> onSnapshot(collection(db,"printers"), s=>{
    setPrinters(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }),[]);

  const byPool = useMemo(()=> {
    const m:Record<string,{queued:number; sent:number; done:number; failed:number}> = {};
    jobs.forEach(j=>{
      const p=j.printerPool||"UNK"; m[p]=m[p]||{queued:0,sent:0,done:0,failed:0};
      if (j.status === 'queued') m[p].queued = (m[p].queued || 0) + 1;
      else if (j.status === 'sent') m[p].sent = (m[p].sent || 0) + 1;
      else if (j.status === 'done') m[p].done = (m[p].done || 0) + 1;
      else if (j.status === 'failed') m[p].failed = (m[p].failed || 0) + 1;
    }); return m;
  },[jobs]);

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="text-xl font-semibold">Komuta Paneli</div>

      {/* Kuyruklar */}
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(byPool).map(([pool,st])=>(
          <div key={pool} className="rounded-2xl border border-white/10 p-3">
            <div className="font-medium mb-2">{pool}</div>
            <div className="flex gap-3 text-xs">
              <Badge k="queued" v={(st as any).queued}/>
              <Badge k="sent" v={(st as any).sent}/>
              <Badge k="done" v={(st as any).done}/>
              <Badge k="failed" v={(st as any).failed}/>
            </div>
          </div>
        ))}
      </div>

      {/* Yazıcı ısı haritası */}
      <Heat printers={printers} jobs={jobs}/>

      <FloorHeat/>
    </div>
  );
}
