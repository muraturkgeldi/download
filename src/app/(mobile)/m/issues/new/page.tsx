"use client";
import { useState } from "react";
export default function NewIssue(){
  const [type,setType]=useState("print"); const [msg,setMsg]=useState(""); const [files,setFiles]=useState<FileList|null>(null); const [ref,setRef]=useState("");
  async function send(){
    const fd=new FormData(); fd.append("type",type); fd.append("ref",ref); fd.append("msg",msg);
    if (files) {
      for (const f of Array.from(files)) fd.append("files", f);
    }
    const r = await fetch("/api/issues", { method:"POST", body:fd }); alert((await r.json()).ok?"Gönderildi":"Hata");
  }
  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Hata Raporu</div>
      <select value={type} onChange={e=>setType(e.target.value)} className="w-full px-3 py-2 rounded bg-white/10">
        <option>print</option><option>scan</option><option>pack</option><option>other</option>
      </select>
      <input value={ref} onChange={e=>setRef(e.target.value)} placeholder="Referans (örn. print_jobs/ID)" className="w-full px-3 py-2 rounded bg-white/10"/>
      <textarea value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Sorunu anlatın" className="w-full h-28 rounded bg-white/10 p-2"/>
      <input type="file" accept="image/*,video/*" multiple onChange={e=>setFiles(e.target.files)}/>
      <button onClick={send} className="px-3 py-2 rounded bg-emerald-700">Gönder</button>
    </div>
  );
}
