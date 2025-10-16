"use client";
import { useEffect, useState } from "react";
import { maskToRegex, autoFormat } from "@/lib/mask";

export default function MaskedInput({ mask, value, onValue }:{ mask:string; value:string; onValue:(v:string)=>void }){
  const [v,setV]=useState(value||"");
  const rx=maskToRegex(mask);
  
  useEffect(()=>setV(value||""),[value]);

  return (
    <div className="space-y-1">
      <input value={v} onChange={e=>{
        const raw = e.target.value;
        const fmt = autoFormat(mask, raw);
        setV(fmt); if (rx.test(fmt)) onValue(fmt);
      }} className="px-3 py-2 rounded bg-white/10 font-mono tracking-wider w-full"/>
      {!rx.test(v) && <div className="text-xs text-amber-300">Beklenen: {mask}</div>}
    </div>
  );
}
