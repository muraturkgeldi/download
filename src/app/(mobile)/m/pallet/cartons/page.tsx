"use client";
import { useState } from "react";
import { enqueue } from "@/lib/offlineQueue";
import { nextSerial } from "@/lib/offline/serial";
export default function CartonSerials(){
  const [count,setCount]=useState(12);
  const [prefix,setPrefix]=useState("CTN-");
  async function generate(){
    const list = Array.from({length:count}, ()=> prefix + String(nextSerial("carton")).padStart(6,"0"));
    // yerelde göster
    // server'a senkronize olacak iş: her seri için ledger + etiket bas
    await enqueue("cartonBatch", { serials:list });
    alert(`Oluşturuldu (${list.length}) — çevrimdışı kuyruğa alındı`);
  }
  return (
    <div className="p-3 space-y-2 text-sm">
      <div className="font-semibold">Karton Seri Üret</div>
      <div className="flex gap-2">
        <input type="number" value={count} onChange={e=>setCount(+e.target.value)} className="w-24 px-2 py-1 rounded bg-white/10"/>
        <input value={prefix} onChange={e=>setPrefix(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
        <button onClick={generate} className="px-3 py-1 rounded bg-emerald-600">Üret</button>
      </div>
    </div>
  );
}
