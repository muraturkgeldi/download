"use client";
import { useState } from "react";
export default function PrinterStatus(){
  const [txt,setTxt]=useState("—");
  async function check(){
    const r = await fetch("/api/print/argox/status",{ method:"POST" });
    const j = await r.json(); setTxt(JSON.stringify(j,null,2));
  }
  return <div className="p-4 space-y-2 text-sm">
    <button onClick={check} className="px-3 py-2 rounded bg-white/10">Argox ~HS Sorgula</button>
    <pre className="bg-white/5 p-3 rounded-xl text-xs">{txt}</pre>
  </div>;
}
