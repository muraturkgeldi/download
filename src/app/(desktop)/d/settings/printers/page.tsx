"use client";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { useAppStore } from "@/hooks/useAppStore";

export default function PrintersPage(){
  const [host,setHost]=useState("10.0.0.41");
  const [port,setPort]=useState(9100);
  const [lang,setLang]=useState<"PPLB"|"PPLA"|"TSPL">("PPLB");
  const [msg,setMsg]=useState("");
  const uid = useAppStore(s => s.session.uid);

  useEffect(()=>{ (async()=>{
    const s=await getDoc(doc(db,"org_settings","main"));
    const p=(s.data()?.printers?.ARGOX_MAIN)||{};
    setHost(p.host||"10.0.0.41"); setPort(p.port||9100); setLang((p.lang||"PPLB"));
  })(); },[]);

  async function save(){
    if (!uid) return setMsg("Yetki yok");
    setMsg("Kaydediliyor…");
    await setDoc(doc(db,"org_settings","main"), {
      printers: { ARGOX_MAIN: { host, port, lang } },
      audit: { by: uid, at: serverTimestamp() }
    }, { merge:true });
    setMsg("Kaydedildi ✓");
  }

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Yazıcı Ayarları — Argox</div>
      <div className="grid grid-cols-3 gap-2 max-w-xl">
        <input value={host} onChange={e=>setHost(e.target.value)} placeholder="Host" className="px-3 py-2 rounded bg-white/10"/>
        <input type="number" value={port} onChange={e=>setPort(Number(e.target.value)||9100)} placeholder="Port" className="px-3 py-2 rounded bg-white/10"/>
        <select value={lang} onChange={e=>setLang(e.target.value as any)} className="px-3 py-2 rounded bg-white/10">
          <option value="PPLB">PPLB (ZPL-benzeri)</option>
          <option value="PPLA">PPLA (EPL)</option>
          <option value="TSPL">TSPL</option>
        </select>
      </div>
      <button onClick={save} className="px-3 py-2 rounded bg-emerald-600">Kaydet</button>
      {msg && <span className="text-xs opacity-80 ml-2">{msg}</span>}
    </div>
  );
}
