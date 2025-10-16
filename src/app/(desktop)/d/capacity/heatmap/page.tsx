"use client";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";

// util→renk (0: yeşil, 1: kırmızı)
function color(u:number){
  const t = Math.max(0, Math.min(1, u));
  const r = Math.round(255 * t);
  const g = Math.round(200 * (1 - t));
  return `rgb(${r},${g},80)`;
}
export default function Heatmap(){
  const [cells,setCells]=useState<{level:number;aisle:number;bay:number;util:number}[]>([]);
  const [level,setLevel]=useState<number|null>(null);

  useEffect(()=>{ (async()=>{
    const inv = await getDocs(collection(db,"inventory"));
    const cap = await getDocs(collection(db,"loc_capacity"));
    const capMap = new Map(cap.docs.map(d=> [d.id, (d.data() as any).maxQtyBase||0]));
    const locMeta = await getDocs(collection(db,"loc_index"));
    const meta = new Map(locMeta.docs.map(d=> [ (d.data() as any).loc, (d.data() as any) ]));

    const agg = new Map<string,{level:number;aisle:number;bay:number;qty:number;max:number}>();
    inv.docs.forEach(d=>{
      const r:any=d.data(); const m:any=meta.get(r.loc)||{};
      const lvl = m.level ?? 0;
      const k = `${lvl}__${m.aisle||0}__${m.bay||0}`;
      const cur = agg.get(k) || { level:lvl, aisle:m.aisle||0, bay:m.bay||0, qty:0, max:0 };
      cur.qty += Number(r.qtyBase||0);
      cur.max += Number(capMap.get(r.loc)||0);
      agg.set(k, cur);
    });
    setCells(Array.from(agg.values()).map(x=> ({ level: x.level, aisle:x.aisle, bay:x.bay, util: x.max? x.qty/x.max : 0 })));
  })(); },[]);

  const view = useMemo(()=> level==null ? cells : cells.filter(c=> c.level===level), [level, cells]);
  const aisles = useMemo(()=> Array.from(new Set(view.map(c=>c.aisle))).sort((a,b)=>a-b), [view]);
  const bays   = useMemo(()=> Array.from(new Set(view.map(c=>c.bay))).sort((a,b)=>a-b), [view]);

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="flex items-center gap-4">
        <div className="text-lg font-semibold">Kapasite Isı Haritası (Aisle × Bay)</div>
        <select value={level??""} onChange={e=> setLevel(e.target.value===""? null : Number(e.target.value))}
          className="px-2 py-1 bg-white/10 rounded">
          <option value="">Tüm Katlar</option>
          {[...new Set(cells.map(c=>c.level))].sort((a,b)=>a-b).map(l=><option key={l} value={l}>Kat {l}</option>)}
        </select>
      </div>
      <div className="overflow-auto rounded-xl border border-white/10">
        <table className="text-xs">
          <thead><tr><th></th>{bays.map(b=> <th key={b} className="px-2 py-1">B{b}</th>)}</tr></thead>
          <tbody>
            {aisles.map(a=>(
              <tr key={a}>
                <td className="px-2 py-1 font-medium">A{a}</td>
                {bays.map(b=>{
                  const c = view.find(x=> x.aisle===a && x.bay===b);
                  const u = c?.util||0;
                  return (
                    <td key={`${a}_${b}`} title={`${(u*100).toFixed(0)}%`} className="w-10 h-6">
                      <div className="w-10 h-6 rounded" style={{ background: color(u) }}/>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-[11px] opacity-70">Yeşil: boş • Kırmızı: dolu/&gt;=100%</div>
    </div>
  );
}
