"use client";
import { useEffect, useRef } from "react";

type Handlers = { onSave?:()=>void; onNext?:()=>void; onCancel?:()=>void };

export function useVoiceCmd(enabled:boolean, h:Handlers, lang="tr-TR"){
  const recRef = useRef<any>(null);

  useEffect(()=>{
    if(!enabled) {
        try{ recRef.current?.stop?.(); }catch{} 
        recRef.current=null;
        return;
    };
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) {
        console.warn("Speech Recognition not supported by this browser.");
        return;
    }

    const rec = new SR(); rec.lang = lang; rec.continuous = true; rec.interimResults = false;
    rec.onresult = (e:any)=>{
      const text = (e.results?.[e.results.length-1]?.[0]?.transcript || "").toLowerCase().trim();
      if (!text) return;
      if (/^(kaydet|kayd et|save)$/.test(text)) h.onSave?.();
      else if (/^(sonraki|sonraki adım|next)$/.test(text)) h.onNext?.();
      else if (/^(iptal|vazgeç|cancel)$/.test(text)) h.onCancel?.();
    };
    rec.onerror = (e:any)=> {
        console.error("Speech Recognition Error:", e.error);
        if(e.error !== 'no-speech' && e.error !== 'aborted') {
            setTimeout(()=> rec.start(), 800);
        }
    }
    rec.onend = ()=> {
        if(enabled) { // only restart if it's supposed to be enabled
            setTimeout(()=> rec.start(), 500);
        }
    };
    
    try {
        rec.start(); 
    } catch(e) {
        console.error("Could not start speech recognition:", e);
    }
    
    recRef.current = rec;

    return ()=>{ 
        try{ recRef.current?.stop?.(); }catch{} 
        recRef.current=null; 
    };
  },[enabled, h.onSave, h.onNext, h.onCancel, lang]);
}
