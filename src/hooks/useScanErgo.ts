"use client";
import { useEffect, useRef } from "react";

// Android el terminali tetik tuşları: KEYCODE_F9=120, F10=121, F11=122 (modelden modele değişebilir)
const TRIGGER_KEYS = new Set([120,121,122]);

export function useScanErgo(onTrigger:()=>void){
  const lock = useRef(0);

  useEffect(()=>{
    const onKey = (e: KeyboardEvent)=>{
      // Donanım tetik: sadece "down" (tekrar basmaları filtrele)
      if (TRIGGER_KEYS.has(e.keyCode || (e as any).which)) {
        e.preventDefault();
        const now = Date.now();
        if (now - lock.current < 300) return; // 300ms debounce → çift okuma engel
        lock.current = now;
        // Haptics (Vibration API)
        try{ navigator.vibrate?.(20); }catch{}
        onTrigger();
      }
    };
    window.addEventListener("keydown", onKey, { capture:true });
    return ()=> window.removeEventListener("keydown", onKey, { capture:true } as any);
  },[onTrigger]);

  // yazılım tarayıcıları için da dokunma haptics
  function softTap(){
    try{ navigator.vibrate?.(10); }catch{}
    const now = Date.now(); if (now - lock.current < 300) return;
    lock.current = now; onTrigger();
  }
  return { softTap };
}
