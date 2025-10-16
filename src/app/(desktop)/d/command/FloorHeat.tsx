"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { detectCollisions, type Dyn } from "@/lib/rt/collision";

type Hit = { loc:string; t:number; kind:"done"|"failed" };
type Pos = { id:string; x:number; y:number; type:"forklift"|"operator"; at:number };
const trail = new Map<string, Pos[]>(); // id -> son pozisyonlar

export default function FloorHeat(){
  const [hits,setHits]=useState<Hit[]>([]);
  const [positions, setPositions] = useState<Pos[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);

  useEffect(()=> onSnapshot(
    query(collection(db,"print_jobs")), // istersen time filtresi eklersin
    s=> setHits(s.docs.flatMap(d=>{
      const r=d.data() as any;
      // label payload'ında loc varsa say
      return r.loc ? [{ loc:r.loc, t:r.createdAt, kind: r.status==="failed"?"failed":"done" }] : [];
    }))
  ),[]);
  
  useEffect(()=> onSnapshot(collection(db,"telemetry_positions"), s=>{
    s.docs.forEach(d=>{
      const p = d.data() as any as Pos;
      const arr = trail.get(p.id) || [];
      arr.push(p); if (arr.length>200) arr.shift();
      trail.set(p.id, arr);
    });
    const currentPositions = s.docs.map(d => d.data() as any);
    setPositions(currentPositions);

    const vel = (trailArr:Pos[])=>{
      const L = trailArr.length; if (L<2) return {vx:0,vy:0};
      const a=trailArr[L-2], b=trailArr[L-1]; const dt=Math.max(0.1,(b.at-a.at)/1000);
      return { vx:(b.x-a.x)/dt, vy:(b.y-a.y)/dt };
    };
    const dyn: Dyn[] = Array.from(trail.entries()).map(([id,arr])=>{
      const v=vel(arr); 
      const lastPos = arr.at(-1)!;
      return { id, type: lastPos.type, x: lastPos.x, y: lastPos.y, ...v };
    });
    setAlerts(detectCollisions(dyn));

  }),[]);


  const agg = useMemo(()=>{
    const m = new Map<string,{done:number; failed:number}>();
    hits.forEach(h=>{
      const v = m.get(h.loc) || { done:0, failed:0 };
      v[h.kind]++; m.set(h.loc, v);
    });
    return m;
  },[hits]);

  // floor plan: örnek dikdörtgenler
  const cells = [
    { loc:"A01-01", x:5, y:5, w:4, h:2 },
    { loc:"A01-02", x:9, y:5, w:4, h:2 },
    // ...
  ];

  return (
    <div className="rounded-2xl border border-white/10 overflow-hidden">
      <svg viewBox="0 0 100 50" className="w-full h-[320px] bg-white/5">
        {/* koridorlar */}
        <rect x={0} y={0} width={100} height={50} fill="transparent" stroke="rgba(255,255,255,.15)"/>
        {cells.map(c=>{
          const a = agg.get(c.loc) || { done:0, failed:0 };
          const score = a.failed>0 ? Math.min(1, a.failed/5) : Math.min(1, a.done/20)*0.4;
          const color = a.failed>0 ? `rgba(244,63,94,${0.3+0.7*score})` : `rgba(16,185,129,${0.15+0.5*score})`;
          return (
            <g key={c.loc}>
              <rect x={c.x} y={c.y} width={c.w} height={c.h} fill={color} stroke="rgba(255,255,255,.08)"/>
              <text x={c.x+0.2} y={c.y+1.4} fontSize={1.2} fill="white" opacity={0.7}>{c.loc}</text>
            </g>
          );
        })}
        {Array.from(trail.entries()).map(([id,arr])=>{
          const d = arr.map(p=> `${p.x},${p.y}`).join(" ");
          return <polyline key={id} points={d} fill="none" stroke={arr[0]?.type==="forklift"?"#60a5fa":"#fbbf24"} strokeOpacity="0.5" strokeWidth={0.2}/>;
        })}
        {positions.map(p=>(
          <g key={p.id}>
            <circle cx={p.x} cy={p.y} r={0.8} fill={p.type==="forklift"?"#60a5fa":"#fbbf24"}/>
            {/* yön oku: son iki noktanın açısı */}
            {trail.get(p.id)?.slice(-2).length===2 && (()=>{ 
              const [a,b]=trail.get(p.id)!; const ang=Math.atan2(b.y-a.y,b.x-a.x);
              const len=1.4, tx=b.x+Math.cos(ang)*len, ty=b.y+Math.sin(ang)*len;
              return <line x1={b.x} y1={b.y} x2={tx} y2={ty} stroke="white" strokeWidth={0.2} />
            })()}
          </g>
        ))}
         {alerts.map((h,i)=>{
            const a = positions.find(p=>p.id===h.a);
            const b = positions.find(p=>p.id===h.b);
            if (!a || !b) return null;
            return (
              <text key={i} x={(a.x+b.x)/2}
                    y={(a.y+b.y)/2 - 0.8}
                    fontSize={1.2} fill="#fca5a5">⚠︎ {h.dist.toFixed(1)}m {h.ttc?`· ${h.ttc.toFixed(1)}s`:``}</text>
            )
        })}
      </svg>
    </div>
  );
}
