"use client";
import { useEffect, useState } from "react";

export default function PrinterBadge(){
  const [st,setSt]=useState<any>(null);
  useEffect(()=>{ 
    let t:any; 
    (async function poll(){ 
      try{
        const r=await fetch("/api/print/status",{method:"POST"}); 
        setSt(await r.json());
      } finally { 
        t=setTimeout(poll, 5000); 
      } 
    })(); 
    return ()=>clearTimeout(t);
  },[]);
  
  if (!st) return null;

  const ok = st?.argox?.up; 
  const paper = st?.argox?.paper;
  const title = `Argox: ${ok ? `UP / ${paper}` : `DOWN (${st?.argox?.err})`}\nHP: ${st?.hp?.up ? 'UP' : 'DOWN'}`;

  return (
    <div title={title} className={`px-2 py-1 rounded-full text-[11px] ${ok?"bg-emerald-700":"bg-rose-700"}`}>
      🖨️ {ok?"OK":"ERR"}
    </div>
  );
}
