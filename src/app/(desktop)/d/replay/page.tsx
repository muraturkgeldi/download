"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type P = { forkId:string; x:number; y:number; ts:number };
const CELL = 30; // px

function heatColor(v:number){ // m/s
  const t=Math.min(1, v/2.5); const r=Math.round(255*t), g=Math.round(255*(1-t));
  return `rgba(${r},${g},80,0.35)`;
}

export default function Replay(){
  const [from,setFrom]=useState<string>(""); // "2025-10-14T06:00"
  const [to,setTo]=useState<string>("");
  const [data,setData]=useState<P[]>([]);
  const [t,setT]=useState<number>(0); // 0..1 playback ilerlemesi
  const req = useRef<number|undefined>(undefined);

  async function load(){
    const since = new Date(from||Date.now()-3600e3); const until = new Date(to||Date.now());
    const q = query(collection(db,"telemetry"),
      where("ts",">=", since),
      where("ts","<=", until),
      orderBy("ts","asc"));
    const s = await getDocs(q);
    setData(s.docs.map(d=>{
      const r:any=d.data();
      return { forkId:r.forkId, x:r.x||0, y:r.y||0, ts:(r.ts?.toDate?.()?.getTime?.()||Date.now()) };
    }));
    setT(0);
  }

  const forks = useMemo(()=>{
    const by:Record<string,P[]> = {};
    data.forEach(p=> (by[p.forkId]||(by[p.forkId]=[])).push(p));
    return by;
  },[data]);

  // normalize zaman
  const [minTs,maxTs] = useMemo(()=>{
    if(!data.length) return [0,1];
    const min = Math.min(...data.map(p=>p.ts));
    const max = Math.max(...data.map(p=>p.ts));
    return [min,max];
  },[data]);

  const heat:Record<string,{sum:number;count:number}> = useMemo(() => {
    const heatData:Record<string,{sum:number;count:number}> = {};
    data.forEach((p,i)=>{
      if(i===0) return;
      const prev=data[i-1];
      if (p.forkId !== prev.forkId) return;
      const dt=(p.ts-prev.ts)/1000; if(dt<=0) return;
      const v=Math.hypot(p.x-prev.x, p.y-prev.y)/dt;
      const key=`${Math.round(p.x)}_${Math.round(p.y)}`;
      const c=heatData[key]||{sum:0,count:0}; c.sum+=v; c.count++; heatData[key]=c;
    });
    return heatData;
  }, [data]);


  function interp(track:P[], now:number){
    if(track.length===0) return {x:0,y:0};
    if(now<=track[0].ts) return track[0];
    if(now>=track.at(-1)!.ts) return track.at(-1)!;
    let i=1; while(i<track.length && track[i].ts<now) i++;
    const a=track[i-1], b=track[i];
    const u=(now-a.ts)/Math.max(1,(b.ts-a.ts));
    return { x: a.x+(b.x-a.x)*u, y: a.y+(b.y-a.y)*u };
  }

  function play(){
    const start = performance.now();
    const dur = 60_000; // 60sn = tüm pencere
    cancelAnimationFrame(req.current!);
    const step = (t0:number)=>{
      const u = Math.min(1,(performance.now()-start)/dur);
      setT(u);
      if(u<1) req.current=requestAnimationFrame(step);
    };
    req.current=requestAnimationFrame(step);
  }
  function stop(){ cancelAnimationFrame(req.current!); }

  const nowTs = minTs + (maxTs-minTs)*t;

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">AI Replay Viewer</div>
      <div className="flex gap-2">
        <input type="datetime-local" value={from} onChange={e=>setFrom(e.target.value)} className="px-2 py-1 bg-white/10 rounded"/>
        <input type="datetime-local" value={to}   onChange={e=>setTo(e.target.value)}   className="px-2 py-1 bg-white/10 rounded"/>
        <button onClick={load} className="px-3 py-1 bg-white/10 rounded">Yükle</button>
        <button onClick={play} className="px-3 py-1 bg-emerald-600 rounded">▶ Oynat</button>
        <button onClick={stop} className="px-3 py-1 bg-white/10 rounded">⏸ Durdur</button>
        <input type="range" min={0} max={1} step={0.001} value={t} onChange={e=>setT(Number(e.target.value))}/>
      </div>

      <div className="relative w-full h-[560px] bg-slate-900 rounded-xl overflow-hidden">
        {Array.from({length:20},(_,i)=><div key={`h${i}`} className="absolute w-full border-t border-slate-700" style={{top:i*CELL}} />)}
        {Array.from({length:20},(_,i)=><div key={`v${i}`} className="absolute h-full border-l border-slate-700" style={{left:i*CELL}} />)}
        {Object.entries(heat).map(([k,v])=>{
          const [gx,gy]=k.split("_").map(Number);
          const avg=v.sum/Math.max(1,v.count);
          return <div key={k} className="absolute" style={{
            transform:`translate(${gx*CELL}px, ${gy*CELL}px)`,
            width:CELL,height:CELL, background: heatColor(avg)
          }}/>;
        })}
        {Object.entries(forks).map(([fid,track])=>{
          const p = interp(track, nowTs);
          return (
            <div key={fid} className="absolute text-[9px] text-black"
                 style={{ transform:`translate(${p.x*CELL}px, ${p.y*CELL}px)`}}>
              <div className="w-5 h-5 rounded-sm bg-yellow-400 grid place-items-center">{fid.at(-1)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
