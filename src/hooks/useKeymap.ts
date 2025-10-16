"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type MapCfg = { global?: Record<string,string>; pages?: Record<string,Record<string,string>> };

export function useKeymap(handler:(cmd:string)=>void){
  const path = usePathname();
  useEffect(()=>{
    const unsub = onSnapshot(doc(db,"org_settings","main"), s=>{
      const cfg:MapCfg = (s.exists()? (s.data() as any).keymap : {}) || {};
      const pageMap = cfg.pages?.[path] || {};
      function onKey(e:KeyboardEvent){
        const key = e.key; // "Enter","F1"...
        const cmd = pageMap[key] || cfg.global?.[key];
        if (cmd){
          e.preventDefault(); handler(cmd);
        }
      }
      window.addEventListener("keydown", onKey);
      return ()=> window.removeEventListener("keydown", onKey);
    });
    return ()=> unsub();
  },[path, handler]);
}
