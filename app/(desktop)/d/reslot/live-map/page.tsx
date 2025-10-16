
"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

// Lokasyon koordinat çözümleyici (örnek)
function locate(loc:string){
  const parts = (loc || "").split("-");
  return { x: parseInt(parts[0]?.replace("A",""))||0, y: parseInt(parts[1])||0 };
}

export default function LiveForkliftMap(){
  const [forks,setForks]=useState<any[]>([]);
  const [paths,setPaths]=useState<any[]>([]);
  
  useEffect(()=>{
    // aktif forklift pozisyonlarını dinle
    const unsub1=onSnapshot(collection(db,"forklifts"),s=>{
      setForks(s.docs.map(d=>({id:d.id,...(d.data() as any)})));
    });
    // aktif re-slotting rotaları
    const unsub2=onSnapshot(collection(db,"reslot_suggestions"),s=>{
      setPaths(s.docs.map(d=>({id:d.id,...(d.data() as any)})));
    });
    return ()=>{unsub1();unsub2();};
  },[]);

  return (
    <div className="relative w-full h-[600px] bg-slate-900 rounded-xl overflow-hidden">
      {/* grid çizgileri */}
      {Array.from({length:20},(_,i)=>
        <div key={`h${i}`} className="absolute w-full border-t border-slate-700" style={{top:i*30}} />)}
      {Array.from({length:20},(_,i)=>
        <div key={`v${i}`} className="absolute h-full border-l border-slate-700" style={{left:i*30}} />)}

      {/* Forkliftler */}
      {forks.map(f=>(
        <motion.div key={f.id}
          animate={{x:(f.x||0)*30, y:(f.y||0)*30}}
          transition={{duration:1.5, ease:"easeInOut"}}
          className="absolute w-6 h-6 bg-yellow-400 rounded-sm flex items-center justify-center text-[8px] font-bold">
          F
        </motion.div>
      ))}

      {/* Rotalar */}
      {paths.map(p=>{
        if(!p.route) return null;
        const pts = p.route.map((loc:string)=> locate(loc)); // locate() → {x,y}
        if (pts.some((p: any) => isNaN(p.x) || isNaN(p.y))) return null;
        const d = pts.map((pt: any,i: number)=>`${i?"L":"M"}${pt.x*30} ${pt.y*30}`).join(" ");
        return <svg key={p.id} className="absolute w-full h-full pointer-events-none">
          <path d={d} stroke="#4ade80" strokeWidth={2} fill="none" strokeDasharray="4 2" />
        </svg>;
      })}
    </div>
  );
}
