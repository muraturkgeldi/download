"use client";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

function pctl(arr:number[], p:number){ if(!arr.length) return 0; const s=[...arr].sort((a,b)=>a-b); const i=Math.floor((p/100)*(s.length-1)); return s[i]; }

export default function Perf(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ (async()=> {
    const s=await getDocs(collection(db,"perf_logs"));
    setRows(s.docs.map(d=> d.data() as any));
  })(); },[]);
  const fin = rows.map(r=> r.finalizeMs||0), prn = rows.map(r=> r.printMs||0);
  return (
    <div className="p-4 text-sm space-y-2">
      <div className="text-lg font-semibold">Performans (Manifest/Print)</div>
      <div className="grid grid-cols-2 gap-4">
        <Stat title="Finalize median" value={`${pctl(fin,50).toFixed(0)} ms`}/>
        <Stat title="Finalize p95"    value={`${pctl(fin,95).toFixed(0)} ms`}/>
        <Stat title="Print median"    value={`${pctl(prn,50).toFixed(0)} ms`}/>
        <Stat title="Print p95"       value={`${pctl(prn,95).toFixed(0)} ms`}/>
      </div>
    </div>
  );
}
function Stat({title,value}:{title:string; value:string}){
  return <div className="rounded-xl bg-white/5 p-3"><div className="text-xs opacity-70">{title}</div><div className="text-lg font-semibold">{value}</div></div>;
}
