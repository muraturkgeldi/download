
"use client";
import { createContext, useContext, useEffect, useState } from "react";
type Dict = Record<string,string>;
const Ctx = createContext<{t:(k:string)=>string; lang:string; setLang:(l:string)=>void}>({t:k=>k, lang:"tr", setLang:()=>{}});
export function useT(){ return useContext(Ctx); }
async function load(lang:string):Promise<Dict>{
  const m = await import(`@/i18n/${lang}.json`); return m.default as Dict;
}
export default function I18nProvider({ initialLang="tr", children }:{ initialLang?:"tr"|"en"; children:any }){
  // SSR ile aynı değerden başla → hydration güvenli
  const [lang,setLang] = useState<string>(initialLang);
  const [dict,setDict] = useState<Dict>({});
  useEffect(()=>{
    // İstersen localStorage önceliği ver (SSR ile çakışmasın diye effect’te):
    const saved = typeof window!=="undefined" ? localStorage.getItem("lang") : null;
    const next = saved || lang;
    if (next !== lang) setLang(next);
    load(next).then(setDict);
    try{ localStorage.setItem("lang", next); }catch{}
  },[]);
  useEffect(()=>{ load(lang).then(setDict); try{ localStorage.setItem("lang", lang);}catch{} },[lang]);
  return <Ctx.Provider value={{ lang, setLang, t:(k)=> dict[k]||k }}>{children}</Ctx.Provider>;
}
