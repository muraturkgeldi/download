"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";
import { useRouter } from "next/navigation";

function Badge({ok,label,value}:{ok:boolean;label:string;value:any}){
  return <div className={`rounded-2xl p-2 border ${ok?"border-emerald-600 bg-emerald-900/20":"border-white/10 bg-white/5"}`}>
    <div className="text-white/70">{label}</div>
    <div className="text-xs break-all">{value??"-"}</div>
  </div>;
}

export default function PutawayDetail({ params }:{ params:{ id:string } }){
  const [t,setT]=useState<any>(null);
  const [camId,setCamId]=useState<string|null>(null);
  const [gotSku,setGotSku]=useState<string|null>(null);
  const [gotFrom,setGotFrom]=useState<string|null>(null);
  const [gotTo,setGotTo]=useState<string|null>(null);
  const r=useRouter();

  useEffect(()=>{(async()=>{
    const s=await getDoc(doc(db,"putaway_tasks", params.id));
    setT({id:s.id, ...(s.data() as any)});
  })();},[params.id]);

  const ok = useMemo(()=>{
    return !!(t && gotSku===t.sku && (gotFrom||"").toUpperCase()===(t.from||"").toUpperCase() && (gotTo||"").toUpperCase()===(t.to||"A01").toUpperCase());
  },[t,gotSku,gotFrom,gotTo]);

  function onScan(code:string){
    const c = code.trim().toUpperCase();
    // PROTOKOL: LOC:XXXX | SKU:YYYY | plain (fallback)
    if (c.startsWith("LOC:")) {
      const loc = c.slice(4);
      if (!gotFrom) setGotFrom(loc);
      else setGotTo(loc);
      if (navigator.vibrate) navigator.vibrate(20);
      return;
    }
    if (c.startsWith("SKU:")) {
      setGotSku(c.slice(4));
      if (navigator.vibrate) navigator.vibrate(20);
      return;
    }
    // fallback: eğer plain barkod ise SKU say
    setGotSku(c);
    if (navigator.vibrate) navigator.vibrate(20);
  }

  async function complete(){
    if (!ok) return alert("Önce SKU, FROM ve TO doğrulaması yap");
    const call = httpsCallable(getFunctions(), "completePutaway");
    await call({ taskId: t.id });
    r.replace("/m/tasks");
  }

  if (!t) return <div className="p-4">Yükleniyor…</div>;
  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-3">
      <div className="text-lg font-semibold">{t.code}</div>
      <div className="text-sm">SKU: <b>{t.sku}</b> • Qty: {t.qty}</div>
      <div className="text-sm">From: <b>{t.from}</b> → To: <b>{t.to||"A01"}</b></div>

      <ProBarcodeScanner deviceId={camId} setDeviceId={setCamId} inset={0.18} sampleMs={120} successPauseMs={400} onDetected={onScan}/>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <Badge ok={gotSku===t.sku} label={"SKU"} value={gotSku}/>
        <Badge ok={(gotFrom||"").toUpperCase()===(t.from||"").toUpperCase()} label={"FROM"} value={gotFrom}/>
        <Badge ok={(gotTo||"").toUpperCase()===(t.to||"A01").toUpperCase()} label={"TO"} value={gotTo}/>
      </div>

      <button onClick={complete} disabled={!ok} className="w-full py-3 rounded bg-emerald-600 disabled:bg-emerald-900/60">Tamamla</button>
    </div>
  );
}
