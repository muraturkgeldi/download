"use client";
import { useState } from "react";
export default function ImportBundle(){
  const [file,setFile]=useState<File|null>(null); const [res,setRes]=useState<any>(null);
  async function run(){
    if (!file) return;
    const txt = await file.text(); const j = JSON.parse(txt);
    const r = await fetch("/api/labels/bundle/import", { method:"POST", body: JSON.stringify(j) });
    setRes(await r.json());
  }
  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Label Bundle Import</div>
      <input type="file" accept="application/json" onChange={e=>setFile(e.target.files?.[0]||null)} />
      <button onClick={run} className="px-3 py-2 rounded bg-emerald-700">İçe Aktar</button>
      {res && <pre className="text-xs bg-white/5 border border-white/10 rounded-xl p-3">{JSON.stringify(res,null,2)}</pre>}
    </div>
  );
}
