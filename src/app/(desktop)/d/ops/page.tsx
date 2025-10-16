"use client";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useRef, useState } from "react";
import Toggle from "@/components/Toggle";
import Spark from "@/components/Spark";

type KPI = { rcv:number; put:number; pick:number; ship:number; tasksOpen:number; lateDock:number; etaAvg:number };
type Range = "TODAY"|"W7"|"W30";

function rangeToSince(r:Range){
  const base = new Date(); base.setUTCHours(0,0,0,0);
  const d = new Date(base);
  if (r==="W7") d.setUTCDate(base.getUTCDate()-6);
  if (r==="W30") d.setUTCDate(base.getUTCDate()-29);
  return d.toISOString();
}

export default function Ops(){
  const [kpi,setKpi]=useState<KPI>({ rcv:0, put:0, pick:0, ship:0, tasksOpen:0, lateDock:0, etaAvg:0 });
  const [rng,setRng]=useState<Range>(()=> (localStorage.getItem("ops_rng") as Range)||"TODAY");
  const [live,setLive]=useState<boolean>(()=> localStorage.getItem("ops_live")==="1");
  const timerRef = useRef<any>(null);
  const [trend,setTrend]=useState<{rcv:number[];put:number[];pick:number[];ship:number[]}>({rcv:[],put:[],pick:[],ship:[]});
  const [alarm,setAlarm]=useState<string|null>(null);
  const [wh24,setWh24]=useState<{total:number;inErr:number;outErr:number}|null>(null);

  async function load(){
    const since = rangeToSince(rng);
    const led = (await getDocs(query(collection(db,"stock_ledger"), where("at",">=", since)))).docs.map(d=>d.data() as any);
    const rcv = led.filter(x=> String(x.source||"").startsWith("rcv")).length;
    const put = led.filter(x=> String(x.source||"").startsWith("putaway")).length;
    const pick= led.filter(x=> String(x.source||"").startsWith("pick")).length;
    const ship= led.filter(x=> String(x.source||"").startsWith("ship")).length;

    const tasksOpen = (await getDocs(query(collection(db,"pick_tasks"), where("status","in",["pending","batched","assigned"])))).size;

    const ap = (await getDocs(query(collection(db,"appointments"), where("status","==","scheduled")))).docs.map(d=>d.data() as any);
    const lateDock = ap.filter(a=> Date.now() - new Date(a.from).getTime() > 20*60000).length;

    const waves = (await getDocs(collection(db,"waves"))).docs.map(d=>d.data() as any);
    const eta = waves.map(w=> Number(w.etaMin||0)).filter(Boolean);
    const etaAvg = eta.length? Math.round(eta.reduce((a,b)=>a+b,0)/eta.length) : 0;

    setKpi({ rcv, put, pick, ship, tasksOpen, lateDock, etaAvg });
  }

  async function loadTrend(days:number){
    const arr = Array.from({length:days},(_,i)=>{ const d=new Date(); d.setUTCDate(d.getUTCDate()- (days-1-i)); d.setUTCHours(0,0,0,0); return d;});
    const out = { rcv:[] as number[], put:[] as number[], pick:[] as number[], ship:[] as number[] };
    for (const d of arr){
      const since=d.toISOString(); const until=new Date(d); until.setUTCDate(d.getUTCDate()+1);
      const led = (await getDocs(query(collection(db,"stock_ledger"), where("at",">=", since), where("at","<", until.toISOString())))).docs.map(x=>x.data() as any);
      out.rcv.push(led.filter(x=>String(x.source||"").startsWith("rcv")).length);
      out.put.push(led.filter(x=>String(x.source||"").startsWith("putaway")).length);
      out.pick.push(led.filter(x=>String(x.source||"").startsWith("pick")).length);
      out.ship.push(led.filter(x=>String(x.source||"").startsWith("ship")).length);
    }
    setTrend(out);
  }

  useEffect(()=> {
    load();
    loadTrend(rng === "W30" ? 30 : 7);
  },[rng]);

  useEffect(()=>{
    localStorage.setItem("ops_rng", rng);
    localStorage.setItem("ops_live", live ? "1":"0");
    if (timerRef.current){ clearInterval(timerRef.current); timerRef.current=null; }
    if (live){ timerRef.current = setInterval(load, 10_000); }  // 10 saniyede bir
    return ()=> timerRef.current && clearInterval(timerRef.current);
  },[live, rng]);
  
  useEffect(()=>{ (async()=>{
    // basit kontrol: son 10dk print latency > 2.5s?
    const r = await fetch("/api/metrics/summary").catch(()=>null);
    if (r?.ok){ const j = await r.json(); if (j.printLatency5mAvg > 2500) setAlarm(`Print 5dk ort: ${Math.round(j.printLatency5mAvg)} ms`); }
  })(); },[]);

  useEffect(()=>{ (async()=>{
    try{
      const r = await fetch("/api/metrics/webhook-errors-24h", { cache:"no-store" });
      if (r.ok) setWh24(await r.json());
    }catch{}
  })(); },[]);


  const Card = ({label,value,sub, series}:{label:string;value:string|number;sub?:string, series?:number[]})=>(
    <div className="rounded-2xl p-4 bg-white/5 border border-white/10">
      <div className="text-xs opacity-70">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
      {sub && <div className="text-xs opacity-70 mt-1">{sub}</div>}
      {series && <div className="mt-2"><Spark data={series}/></div>}
    </div>
  );

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="text-lg font-semibold">Operasyon Panosu</div>
        <div className="flex gap-2">
          <button onClick={()=>setRng("TODAY")} className={`px-3 py-1.5 rounded-full text-xs ${rng==="TODAY"?"bg-white/20":"bg-white/10"}`}>Bugün</button>
          <button onClick={()=>setRng("W7")}   className={`px-3 py-1.5 rounded-full text-xs ${rng==="W7"?"bg-white/20":"bg-white/10"}`}>7 Gün</button>
          <button onClick={()=>setRng("W30")}  className={`px-3 py-1.5 rounded-full text-xs ${rng==="W30"?"bg-white/20":"bg-white/10"}`}>30 Gün</button>
        </div>
        <Toggle checked={live} onChange={setLive} label="Canlı Yenile (10sn)" />
        {alarm && <span className="ml-2 px-2 py-1 rounded-full bg-amber-600 text-xs">{alarm}</span>}
        {wh24 && (
          <span className={`ml-2 px-2 py-1 rounded-full text-xs ${wh24.total>0?"bg-rose-600":"bg-emerald-700"}`}>
            Webhook Errors 24h: {wh24.total}
            {wh24.total>0 && <span className="opacity-80"> (in:{wh24.inErr}, out:{wh24.outErr})</span>}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <Card label={`RCV (${rng})`} value={kpi.rcv} series={trend.rcv} />
        <Card label={`Putaway (${rng})`} value={kpi.put} series={trend.put} />
        <Card label={`Pick (${rng})`} value={kpi.pick} series={trend.pick} />
        <Card label={`Sevk (${rng})`} value={kpi.ship} series={trend.ship} />
        <Card label="Açık Pick Görev" value={kpi.tasksOpen} />
        <Card label="Geç Rampalar" value={kpi.lateDock} sub={kpi.etaAvg?`Ortalama ETA: ${kpi.etaAvg} dk`:undefined}/>
      </div>
    </div>
  );
}
