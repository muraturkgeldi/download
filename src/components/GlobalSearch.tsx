"use client";
import { useEffect, useState } from "react";
export default function GlobalSearch(){
  const [q,setQ]=useState(""); const [hits,setHits]=useState<any[]>([]);
  useEffect(()=>{ const t=setTimeout(async()=>{
    if(!q.trim()){ setHits([]); return; }
    const r=await fetch("/api/search?q="+encodeURIComponent(q)); const j=await r.json(); setHits(j.hits||[]);
  },200); return ()=>clearTimeout(t); },[q]);
  return (
    <div className="relative">
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Ara: SKU / Palet / Lokasyon"
        className="px-3 py-2 rounded bg-white/10 text-sm w-72" />
      {!!hits.length && (
        <div className="absolute mt-1 w-96 max-h-72 overflow-auto bg-black/70 rounded-xl text-xs p-2 z-20">
          {hits.map((h,i)=>(
            <a key={i} href={h.kind==="product"?`/d/products/${h.ref}`:h.kind==="loc"?`/d/loc/${h.ref}`:`/d/pallets/${h.ref}`}
               className="flex items-center justify-between px-2 py-1 rounded hover:bg-white/10">
              <span>{h.name}</span><span className="opacity-60">{h.kind}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
