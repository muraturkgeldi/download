"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export default function NewCountSession(){
  const [title,setTitle]=useState("Cycle-"+Date.now());
  const [mode,setMode]=useState<"blind"|"guided">("blind");
  const [csv,setCsv]=useState("A01-01,FG-100\nA01-02,FG-200"); // guided için: loc,sku

  async function create(){
    const call = httpsCallable(getFunctions(app),"createCountSession");
    if (mode==="guided"){
      const items = csv.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{
        const [loc, sku] = l.split(",").map(x=>x.trim());
        return { loc: (loc||"").toUpperCase(), sku: (sku||"").toUpperCase(), blind:false };
      });
      const r:any = await call({ title, mode:"guided", items });
      alert("Session: "+r.data.sessionId);
    }else{
      const r:any = await call({ title, mode:"blind" });
      alert("Session: "+r.data.sessionId+"\n→ Blind alanları seedBlindCount ile üret.");
    }
  }

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Cycle Count — Yeni Oturum</div>
      <div className="grid grid-cols-2 gap-2 max-w-3xl">
        <input value={title} onChange={e=>setTitle(e.target.value)} className="px-3 py-2 rounded bg-white/10"/>
        <select value={mode} onChange={e=>setMode(e.target.value as any)} className="px-3 py-2 rounded bg-white/10">
          <option value="blind">Blind</option><option value="guided">Guided</option>
        </select>
      </div>
      {mode==="guided" && (
        <textarea value={csv} onChange={e=>setCsv(e.target.value)} rows={8}
          className="w-full px-3 py-2 rounded bg-white/10 font-mono" />
      )}
      <button onClick={create} className="px-3 py-2 rounded bg-emerald-600">Oluştur</button>
    </div>
  );
}
