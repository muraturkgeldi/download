"use client";
import { useState } from "react";

export default function QuickNumpad({ onPick }:{ onPick:(n:number)=>void }){
  const [open,setOpen]=useState(false);
  const keys = ["1","2","5","10","20","50","100","CLR","OK"];

  function tap(k:string){
    if (k==="OK"){ setOpen(false); return; }
    if (k==="CLR"){ onPick(0); return; }
    onPick(Number(k));
  }

  return (
    <div className="relative">
      <button onClick={()=>setOpen(v=>!v)} className="px-2 py-1 rounded bg-white/10 text-xs">#</button>
      {open && (
        <div className="absolute right-0 mt-2 p-2 rounded-xl border border-white/10 bg-[#0e1117] grid grid-cols-3 gap-2 z-10">
          {keys.map(k=>(
            <button key={k} onClick={()=>tap(k)} className="px-3 py-2 rounded bg-white/10 text-xs">{k}</button>
          ))}
        </div>
      )}
    </div>
  );
}
