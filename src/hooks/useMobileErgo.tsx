"use client";
import { useEffect, useMemo, useState } from "react";
export function useOneHand(enabled:boolean){
  return enabled? "pb-20 pr-16" : ""; // sağ alt başparmak erişimi için boşluk
}
export function useVoiceScan(enabled:boolean, onText:(t:string)=>void){
  useEffect(()=>{
    if (!enabled) return;
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) return;
    const rec = new SR(); rec.continuous=false; rec.lang="tr-TR";
    rec.onresult = (e:any)=>{ const t = e.results?.[0]?.[0]?.transcript || ""; onText(t.toUpperCase().replace(/\s/g,"")); };
    (window as any).__voiceScan = rec;
  },[enabled,onText]);
  function start(){ (window as any).__voiceScan?.start?.(); }
  return { start };
}
