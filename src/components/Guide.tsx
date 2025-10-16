"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, onSnapshot } from "firebase/firestore";

export default function Guide({ path }:{ path:string }){
  const [steps,setSteps]=useState<any[]|null>(null);
  useEffect(()=> {
    const unsub = onSnapshot(doc(db,"org_settings","main"), s=>{
        const r:any=s.data()||{}; 
        if (r.flags?.["guide.enabled"]) {
            setSteps(r.guides?.[path]||null);
        } else {
            setSteps(null);
        }
    });
    return () => unsub();
  },[path]);

  useEffect(()=>{
    if (!steps?.length) return;
    let i=0; 
    let cleanup: any[]=[];

    function clearTips() {
        cleanup.forEach(fn => fn());
        cleanup = [];
    }

    function focusStep(){
      clearTips();
      const st = steps[i]; 
      if (!st) return;
      const el = document.querySelector(st.sel) as HTMLElement|null;
      if (!el) return;

      const tip = document.createElement("div");
      tip.className = "fixed z-50 bg-black/80 text-white text-xs p-3 rounded-xl shadow-xl max-w-xs animate-in fade-in";
      tip.innerHTML = `<div class="font-semibold mb-1">${st.title}</div><div>${st.text}</div><div class="mt-2 opacity-70">Devam etmek için tıkla</div>`;
      
      const r = el.getBoundingClientRect();
      const tipTop = r.bottom + 8;
      const tipLeft = Math.max(8, r.left);

      tip.style.left = `${tipLeft}px`;
      tip.style.top  = `${tipTop}px`;

      document.body.appendChild(tip);

      const next = ()=>{ 
          tip.remove(); 
          i++; 
          if (i<steps.length) focusStep(); 
      };
      tip.addEventListener("click", next);
      cleanup.push(()=> tip.remove());
    }

    focusStep();
    return ()=> clearTips();
  },[steps]);

  return null;
}
