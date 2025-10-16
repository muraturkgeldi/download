"use client";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";

function daysToFull(qty:number, max:number, dailyDelta:number){
  if (dailyDelta<=0) return Infinity;
  return (max - qty) / dailyDelta;
}

export default function Capacity(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{
    const inv = await getDocs(collection(db,"inventory"));
    const out:any[]=[];
    for (const d of inv.docs){
      const r:any = d.data();
      const c = await getDoc(doc(db,"loc_capacity", r.loc));
      const max = c.exists()? (c.data() as any).maxQtyBase||0 : 0;
      out.push({ loc:r.loc, sku:r.sku, qty:r.qtyBase||0, max, util: max? (r.qtyBase||0)/max : 0 });
    }
    setRows(out);
  })(); },[]);

  const over = useMemo(()=> rows.filter(r=> r.util>1), [rows]);
  const hi   = useMemo(()=> rows.filter(r=> r.util>0.85 && r.util<=1), [rows]);

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Kapasite Planlama</div>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Toplam Lokasyon" value={new Set(rows.map(r=>r.loc)).size}/>
        <Stat label="Aşım (>%100)" value={over.length}/>
        <Stat label="Yüksek Doluluk (>%85)" value={hi.length}/>
      </div>
      <table className="w-full text-xs mt-3">
        <thead className="bg-white/5"><tr><th>Loc</th><th>SKU</th><th>Qty</th><th>Max</th><th>Doluluk</th></tr></thead>
        <tbody>
          {rows.sort((a,b)=> b.util-a.util).slice(0,60).map((r,i)=>(
            <tr key={i} className="border-t border-white/10">
              <td className="px-2 py-1">{r.loc}</td>
              <td className="text-center">{r.sku}</td>
              <td className="text-center">{r.qty}</td>
              <td className="text-center">{r.max}</td>
              <td className={`text-center ${r.util>1?"text-rose-400": r.util>0.85?"text-amber-300":"text-white/80"}`}>{r.util ? (r.util*100).toFixed(0) : 0}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Stat({label,value}:{label:string; value:any}){ return <div className="rounded-xl bg-white/5 p-3"><div className="text-xs opacity-70">{label}</div><div className="text-lg font-semibold">{value}</div></div>; }
