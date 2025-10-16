"use client";
import { useState } from "react";
import LabelPreview from "@/components/LabelPreview";
import { buildCourierBig } from "@/lib/labels/carriers"; // var

export default function Labels(){
  const [raw,setRaw]=useState("^XA^LH20,20^FO20,20^FDÖrnek Etiket^FS^FO20,80^BQN,2,6^FDQA,HELLO^FS^XZ");

  return (
    <div className="p-4 grid md:grid-cols-2 gap-4 text-sm">
      <div className="space-y-3">
        <div className="font-semibold">Etiket Kaynağı (ZPL/TSPL)</div>
        <textarea value={raw} onChange={e=>setRaw(e.target.value)}
          className="w-full h-[320px] bg-white/5 border border-white/10 rounded-xl p-3 font-mono text-xs"/>
        <div className="flex gap-2">
          <button onClick={()=>{
            const s = buildCourierBig(
              { consignee:{name:"AHMET CANDAN"}, parcelCount:2 },
              { pieceIndex:1, totalPieces:2 },
              "PPLB",
              { bold:true }
            );
            setRaw(s);
          }} className="px-3 py-2 rounded bg-white/10">Courier (Big) Örnek</button>
        </div>
      </div>
      <div className="space-y-2">
        <div className="font-semibold">Önizleme</div>
        <LabelPreview raw={raw} w={600} h={300}/>
      </div>
    </div>
  );
}
