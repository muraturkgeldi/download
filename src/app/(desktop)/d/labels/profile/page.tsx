"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";

const DEFAULT = { dpi:203, size:{ wmm:100, hmm:70 }, rotate:0, argox:{ host:"10.0.0.41", port:9100, lang:"PPLB" }, hp:{ url:"http://10.0.0.50:631/ipp/print" }, courierBold:false };

export default function LabelProfile(){
  const [json,setJson]=useState(JSON.stringify(DEFAULT,null,2));
  const [info,setInfo]=useState("");

  useEffect(()=>{ (async()=>{
    const s=await getDoc(doc(db,"org_settings","main"));
    const p = s.data()?.labelProfile || DEFAULT;
    setJson(JSON.stringify(p,null,2));
  })(); },[]);

  async function save(){
    try{
      const obj = JSON.parse(json);
      await setDoc(doc(db,"org_settings","main"), { labelProfile: obj }, { merge:true });
      localStorage.setItem("label_profile", JSON.stringify(obj));
      setInfo("Kaydedildi ✓");
    }catch(e:any){ setInfo("Hata: " + e.message); }
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Etiket Profili</div>
      <textarea value={json} onChange={e=>setJson(e.target.value)} className="w-full h-[320px] bg-white/5 border border-white/10 rounded-xl p-3 font-mono text-xs"/>
      <div className="flex gap-2">
        <button onClick={save} className="px-3 py-2 rounded bg-emerald-600">Kaydet</button>
        <button onClick={()=>{
          const a=document.createElement("a");
          a.href="data:application/json;charset=utf-8,"+encodeURIComponent(json);
          a.download="label_profile.json"; a.click();
        }} className="px-3 py-2 rounded bg-white/10">Dışa Aktar</button>
        <input type="file" accept="application/json" onChange={e=>{
          const f=e.target.files?.[0]; if(!f) return;
          const r=new FileReader(); r.onload=()=> setJson(String(r.result||"{}")); r.readAsText(f);
        }} />
      </div>
      {info && <div className="text-xs opacity-70">{info}</div>}
    </div>
  );
}
