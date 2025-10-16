"use client";
import { useState } from "react";

export default function ImportExport(){
  const [col,setCol]=useState("products");
  const [fmt,setFmt]=useState("csv");
  const [text,setText]=useState("[]");
  const [msg,setMsg]=useState("");

  async function doExport(){
    const r = await fetch(`/api/admin/export?col=${col}&fmt=${fmt}`);
    if (fmt==="json"){ const j=await r.json(); setText(JSON.stringify(j.rows,null,2)); }
    else { setText(await r.text()); }
  }
  async function doImport(){
    try{
      const rows = JSON.parse(text);
      const r = await fetch("/api/admin/import",{ method:"POST", body: JSON.stringify({ col, rows }) });
      const j = await r.json(); setMsg(`OK:${j.stats.ok} FAIL:${j.stats.fail}`+(j.errors?.length? " • Hatalar konsolda":""));
      if (j.errors?.length) console.warn(j.errors);
    }catch{ setMsg("JSON parse hatası"); }
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Import / Export</div>
      <div className="flex flex-wrap gap-2 items-center">
        <select value={col} onChange={e=>setCol(e.target.value)} className="px-2 py-1 rounded bg-white/10 text-xs">
          <option value="products">products</option>
          <option value="loc_index">loc_index</option>
          <option value="users">users</option>
        </select>
        <select value={fmt} onChange={e=>setFmt(e.target.value)} className="px-2 py-1 rounded bg-white/10 text-xs">
          <option value="csv">csv</option>
          <option value="json">json</option>
        </select>
        <button onClick={doExport} className="px-3 py-2 rounded bg-white/10">Export</button>
        <button onClick={doImport} className="px-3 py-2 rounded bg-emerald-600">Import</button>
        {msg && <span className="text-xs opacity-80">{msg}</span>}
      </div>
      <textarea value={text} onChange={e=>setText(e.target.value)} className="w-full h-[60vh] font-mono bg-white/5 rounded-2xl p-3" />
      <div className="text-xs opacity-70">JSON ile import edin. Export → JSON deyip düzenleyip Import yapabilirsiniz.</div>
    </div>
  );
}
