"use client";
import { useState } from "react";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";

export default function ScanFill({ onFill }:{ onFill:(code:string)=>void }){
  const [open,setOpen]=useState(false);
  const [camId,setCamId]=useState<string|null>(null);
  return (
    <div className="flex items-center gap-2">
      <button onClick={()=>setOpen(v=>!v)} className="px-2 py-1 rounded bg-white/10 text-xs">
        {open? "Kapat":"Tara"}
      </button>
      {open && <div className="rounded-lg border border-white/10">
        <ProBarcodeScanner deviceId={camId} setDeviceId={setCamId} inset={0.25} onDetected={(v)=>{ onFill(v.trim()); setOpen(false); }} />
      </div>}
    </div>
  );
}
