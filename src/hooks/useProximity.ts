"use client";
import { useEffect, useState } from "react";

export function useProximity(target:{x:number,y:number}|null, user?:{x:number,y:number}|null){
  const [near,setNear]=useState(false);

  useEffect(()=>{
    if(!target || !user) return;
    const dx=user.x-target.x, dy=user.y-target.y;
    const dist=Math.sqrt(dx*dx+dy*dy);
    const close = dist < 5; // 5 metre
    if(close && !near){
      try{ navigator.vibrate?.([60,40,60]); }catch{}
      const el=document.body;
      el.style.transition="background 0.2s";
      el.style.background="rgba(0,255,0,0.2)";
      setTimeout(()=> {
        if(el) el.style.background="";
      },300);
    }
    setNear(close);
  },[target,user, near]);

  return near;
}
