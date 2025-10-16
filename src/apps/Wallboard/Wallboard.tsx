"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";

export default function Wallboard(){
  const [pick,setPick]=useState<any[]>([]);
  const [put,setPut]=useState<any[]>([]);
  useEffect(()=>{
    const o1=onSnapshot(query(collection(db,"picking_tasks")), s=>setPick(s.docs.map(d=>({id:d.id,...(d.data() as any)}))));
    const o2=onSnapshot(query(collection(db,"putaway_tasks")), s=>setPut(s.docs.map(d=>({id:d.id,...(d.data() as any)}))));
    return ()=>{o1();o2();};
  },[]);
  const kpi = useMemo(()=>{
    const pend = pick.filter(x=>x.status==="pending").length + put.filter(x=>x.status==="pending").length;
    const inpr = pick.filter(x=>x.status==="in_progress").length + put.filter(x=>x.status==="in_progress").length;
    const breach = pick.concat(put).filter(x=>x.slaBreached).length;
    return { pend, inpr, breach };
  },[pick,put]);

  const danger = kpi.breach>0 || kpi.pend>200;
  useEffect(()=>{ if (danger) document.title="🚨 WALLBOARD"; },[danger]);

  return (
    <div className="w-full h-[100dvh] p-6" style={{background: danger?"#2a0b0b":"var(--bg)"}}>
      <div className="text-4xl font-bold mb-4">WALLBOARD</div>
      <div className="grid grid-cols-3 gap-4">
        <Card title="Bekleyen" value={kpi.pend}/>
        <Card title="Devam Eden" value={kpi.inpr}/>
        <Card title="SLA İhlali" value={kpi.breach} alert={kpi.breach>0}/>
      </div>
      <div className="text-xs text-white/60 mt-6">Eşikler: Bekleyen &gt; 200 veya SLA ihlali &gt; 0 → KIRMIZI alarm.</div>
    </div>
  );
}
function Card({title,value,alert}:{title:string;value:number;alert?:boolean}){
  return <div className={`rounded-3xl p-6 border ${alert?"border-rose-500 bg-rose-900/30":"border-white/10 card"}`}>
    <div className="text-sm text-muted">{title}</div>
    <div className="text-6xl font-black">{value}</div>
  </div>;
}
