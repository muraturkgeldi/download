
"use client";
import { db } from "@/lib/firebase/config";
import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";

const meta:Record<string,{name:string; emoji:string}> = {
  rookie_receiver: { name:"RCV Acemi", emoji:"📦" },
  label_cadet:     { name:"Etiket Çaylak", emoji:"🏷️" },
};

export default function Badges({ uid }:{ uid:string }){
  const [b,setB]=useState<Record<string,{at:any}>>({});
  useEffect(()=> onSnapshot(doc(db,"badges", uid), s=> setB((s.data() as any)||{})),[uid]);
  const ids = Object.keys(b||{});
  if (!ids.length) return null;
  return (
    <div className="flex gap-2 flex-wrap">
      {ids.map(id=>(
        <div key={id} className="px-2 py-1 rounded-xl bg-white/10 text-xs">
          <span className="mr-1">{meta[id]?.emoji||"🏅"}</span>{meta[id]?.name||id}
        </div>
      ))}
    </div>
  );
}
