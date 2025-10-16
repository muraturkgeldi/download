"use client";
import { collection, onSnapshot, doc, setDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";

type Row = { id:string; name:string; planS:number; planE:number; actS?:number; actE?:number, resource?: string };

function toTs(v:any){ return v?.toDate?.()?.getTime?.() || (typeof v==="number"?v: undefined); }
const DAY = 24*3600e3;

async function checkOverlap(id:string, resource:string, s:number, e:number){
  if (!resource) return [];
  const qs = await getDocs(query(collection(db,"work_orders"), where("resource","==",resource)));
  return qs.docs
    .map(d=>({id:d.id, ...(d.data() as any)}))
    .filter(d=> d.id!==id)
    .filter(d=>{
      const ps = d.plannedStart?.toDate?.()?.getTime?.()||0;
      const pe = d.plannedEnd?.toDate?.()?.getTime?.()||0;
      return Math.max(ps, s) < Math.min(pe, e); // overlap
    });
}

export default function WOGantt(){
  const [rows,setRows]=useState<Row[]>([]);
  const [zoom,setZoom]=useState<"d"|"w">("w");
  const [drag,setDrag]=useState<{id:string; kind:"start"|"end"; startX:number; orig:number} | null>(null);

  useEffect(()=> onSnapshot(collection(db,"work_orders"), s=>{
    const out:Row[]=[];
    s.docs.forEach(d=>{
      const r:any = d.data();
      const planS = toTs(r.plannedStart)||Date.now();
      const planE = toTs(r.plannedEnd)|| (planS + 2*DAY);
      out.push({
        id: d.id,
        name: r.sku || d.id,
        planS, planE,
        actS: toTs(r.startedAt),
        actE: toTs(r.finishedAt),
        resource: r.resource
      });
    });
    setRows(out);
  }),[]);

  const minTs = useMemo(()=> rows.length > 0 ? Math.min(...rows.map(r=>r.planS)) : Date.now(), [rows]);
  const maxTs = useMemo(()=> rows.length > 0 ? Math.max(...rows.map(r=>r.planE)) : Date.now() + DAY, [rows]);
  const span = maxTs-minTs || DAY;

  const width = 900;
  const pxPerMs = width / span * (zoom==="d" ? 1.6 : 1);

  function onHandleMouseDown(e:React.MouseEvent, r:Row, kind:"start"|"end"){
    const startX = e.clientX;
    const orig = kind==="start" ? r.planS : r.planE;
    setDrag({ id:r.id, kind, startX, orig });
  }
  function onMouseMove(e:React.MouseEvent){
    if(!drag) return;
    const deltaPx = e.clientX - drag.startX;
    const deltaMs = deltaPx / pxPerMs;
    const snap = 30*60*1000; // 30dk ızgara
    const newTs = Math.round((drag.orig + deltaMs)/snap)*snap;
    setRows(rows=> rows.map(x=> x.id!==drag.id ? x : (
      drag.kind==="start" ? { ...x, planS: Math.min(newTs, x.planE-15*60*1000) }
                          : { ...x, planE: Math.max(newTs, x.planS+15*60*1000) }
    )));
  }
  async function onMouseUp(){
    if(!drag) return;
    const r = rows.find(x=> x.id===drag.id)!;
    setDrag(null);
    
    const overlaps = await checkOverlap(r.id, r.resource || "", r.planS, r.planE);
    if (overlaps.length){
      alert(`⚠️ Çakışma: ${overlaps.map(x=>x.id).join(", ")} aynı kaynağı kullanıyor`);
      // Revert changes on overlap
      // You might want to store the original state before dragging to revert accurately
      return;
    }

    // Firestore'a yaz
    await setDoc(doc(db,"work_orders", r.id), { plannedStart:new Date(r.planS), plannedEnd:new Date(r.planE) }, { merge:true });
  }

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">Üretim Gantt</div>
        <select value={zoom} onChange={e=>setZoom(e.target.value as any)} className="px-2 py-1 bg-white/10 rounded">
          <option value="w">Hafta</option><option value="d">Gün</option>
        </select>
      </div>
      <div className="rounded-xl border border-white/10 overflow-auto">
        <svg width={width+180} height={rows.length*32+40} onMouseMove={onMouseMove} onMouseUp={onMouseUp}>
          {/* Grid & time scale */}
          <g transform="translate(160,20)">
            {/* scale ticks (her gün) */}
            {Array.from({length:Math.ceil(span/DAY)+1},(_,i)=>{
              const x = (i*DAY)*pxPerMs;
              const ts = new Date(minTs + i*DAY);
              const label = ts.toISOString().slice(5,10);
              return (
                <g key={i}>
                  <line x1={x} y1={0} x2={x} y2={rows.length*32+20} stroke="rgba(255,255,255,0.08)"/>
                  <text x={x+2} y={-2} fontSize="10" fill="#bbb">{label}</text>
                </g>
              );
            })}
            {/* bars */}
            {rows.map((r,idx)=>{
              const y = idx*32 + 10;
              const planX = (r.planS - minTs) * pxPerMs;
              const planW = Math.max(4,(r.planE - r.planS) * pxPerMs);
              const actX = r.actS ? (r.actS - minTs) * pxPerMs : undefined;
              const actW = r.actS && r.actE ? Math.max(4,(r.actE - r.actS) * pxPerMs) : undefined;
              return (
                <g key={r.id}>
                  {/* row label */}
                  <text x={-8} y={y+12} textAnchor="end" fontSize="11" fill="#ddd">{r.name}</text>
                  {/* plan */}
                  <rect x={planX} y={y} width={planW} height={8} fill="rgba(255,255,255,0.20)" rx={3}/>
                   <rect x={planX-4} y={y-2} width={6} height={12} fill="rgba(255,255,255,0.35)" rx={2} className="cursor-ew-resize"
                        onMouseDown={(e)=>onHandleMouseDown(e,r,"start")}/>
                  <rect x={planX+planW-2} y={y-2} width={6} height={12} fill="rgba(255,255,255,0.35)" rx={2} className="cursor-ew-resize"
                        onMouseDown={(e)=>onHandleMouseDown(e,r,"end")}/>

                  {/* actual */}
                  {actX!==undefined && actW!==undefined &&
                    <rect x={actX} y={y-2} width={actW} height={12} fill="rgba(16,185,129,0.9)" rx={3}/>
                  }
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
