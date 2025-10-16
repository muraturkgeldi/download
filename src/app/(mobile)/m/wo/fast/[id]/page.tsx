"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";
import ScanFill from "@/components/ScanFill";
import QuickNumpad from "@/components/QuickNumpad";
import { enqueue } from "@/lib/offlineQueue";

export default function WOFast({ params }:{ params:{ id:string } }){
  const [wo,setWo]=useState<any>(null);
  const [routing,setRouting]=useState<any[]>([]);
  const [busy,setBusy]=useState(false);

  // Step tamamlama
  const [good,setGood]=useState<number>(0);
  const [scrap,setScrap]=useState<number>(0);
  const [hold,setHold]=useState(false);

  // RM tüketim
  const [rmSku,setRmSku]=useState(""); 
  const [rmQty,setRmQty]=useState<number>(1);
  const [rmLoc,setRmLoc]=useState("");

  // WIP transfer
  const [toLoc,setToLoc]=useState("");

  useEffect(()=>{(async()=>{
    const s=await getDoc(doc(db,"work_orders", params.id)); 
    if (s.exists()){
      const w = {id:s.id, ...(s.data() as any)};
      setWo(w);
      setRmLoc(w.wipLoc || "WIP");
      setToLoc(w.fgLoc || "FG");
      const r = await getDoc(doc(db,"routings", w.sku));
      if (r.exists()) setRouting(((r.data() as any).steps)||[]);
    }
  })();},[params.id]);

  const idx = Number(wo?.curStepIdx||0);
  const cur = routing[idx]; 
  const next = routing[idx+1];

  const canAdvance = useMemo(()=> (good>0 || scrap>0) && !!wo, [good,scrap,wo]);

  async function advance(){
    if (!canAdvance || busy) return;
    setBusy(true);
    try{
      await enqueue("woAdvanceStep", { woId: wo.id, goodQty: good||0, scrapQty: scrap||0, hold });
      if (navigator.vibrate) navigator.vibrate(8);
      const s=await getDoc(doc(db,"work_orders", wo.id)); setWo({id:s.id, ...(s.data() as any)});
      setGood(0); setScrap(0); setHold(false);
    } finally { setBusy(false); }
  }

  async function issueRM(){
    if (!rmSku || !rmQty || busy) return;
    setBusy(true);
    try{
      await enqueue("woIssue", { woId: wo.id, sku: rmSku.trim().toUpperCase(), qty: Number(rmQty), loc: (rmLoc||wo.wipLoc||"WIP").toUpperCase() });
      if (navigator.vibrate) navigator.vibrate(8);
      setRmQty(1);
    } finally { setBusy(false); }
  }

  async function moveWIP(){
    if (!toLoc || busy) return;
    setBusy(true);
    try{
      await enqueue("stockTransfer", { sku: (next?.outSku || cur?.outSku || wo.sku).toUpperCase(), from: (wo.wipLoc||"WIP").toUpperCase(), to: toLoc.trim().toUpperCase(), qty: Number(good||1) });
      if (navigator.vibrate) navigator.vibrate(8);
    } finally { setBusy(false); }
  }

  if (!wo) return <div className="p-4">Yükleniyor…</div>;

  return (
    <div className="space-y-4">
      {/* Başlık */}
      <div className="text-lg font-semibold">{wo.code} • {wo.sku}</div>
      <div className="text-sm text-white/70">Durum: {wo.status} • WIP: {wo.wipLoc} → FG: {wo.fgLoc}</div>

      {/* Adım Bilgisi */}
      <div className="rounded-2xl border border-white/10 p-3">
        <div className="text-xs text-white/60">Mevcut Adım</div>
        <div className="text-sm">{cur ? `${cur.op} • ${cur.name} → ${cur.outSku}` : "(routing yok / son)"}</div>
        <div className="mt-2 text-xs text-white/60">Sonraki</div>
        <div className="text-sm">{next ? `${next.op} • ${next.name} → ${next.outSku}` : "FG kabul"}</div>
      </div>

      {/* GOOD / SCRAP hızlı giriş */}
      <div className="rounded-2xl border border-white/10 p-3 space-y-3">
        <div className="text-sm font-medium">Adım Tamamlama</div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-white/70">Good</label>
            <div className="flex gap-2">
              <input value={good} onChange={e=>setGood(Number(e.target.value||0))} inputMode="numeric"
                     className="flex-1 px-3 py-2 rounded bg-white/10"/>
              <QuickNumpad onPick={(n)=>setGood(n)} />
            </div>
            <div className="flex gap-2 mt-2">
              {[1,5,10,20].map(n=>(
                <button key={n} onClick={()=>setGood((g)=>g+n)} className="px-2 py-1 rounded bg-white/10 text-xs">+{n}</button>
              ))}
              <button onClick={()=>setGood(0)} className="ml-auto px-2 py-1 rounded bg-white/10 text-xs">Sıfırla</button>
            </div>
          </div>

          <div>
            <label className="text-xs text-white/70">Scrap</label>
            <div className="flex gap-2">
              <input value={scrap} onChange={e=>setScrap(Number(e.target.value||0))} inputMode="numeric"
                     className="flex-1 px-3 py-2 rounded bg-white/10"/>
              <QuickNumpad onPick={(n)=>setScrap(n)} />
            </div>
            <div className="flex gap-2 mt-2">
              {[1,5,10].map(n=>(
                <button key={n} onClick={()=>setScrap((g)=>g+n)} className="px-2 py-1 rounded bg-white/10 text-xs">+{n}</button>
              ))}
              <button onClick={()=>setScrap(0)} className="ml-auto px-2 py-1 rounded bg-white/10 text-xs">Sıfırla</button>
            </div>
          </div>
        </div>

        <label className="text-sm mt-2 flex items-center gap-2">
          <input type="checkbox" checked={hold} onChange={e=>setHold(e.target.checked)} />
          Adım sonunda WIP’te beklet (HOLD)
        </label>

        <button onClick={advance} disabled={!canAdvance || busy}
                className="w-full py-3 rounded bg-emerald-600 disabled:bg-emerald-900/60">
          {busy? "İşleniyor…" : "Adımı Tamamla"}
        </button>
      </div>

      {/* RM Tüket (scan destekli) */}
      <div className="rounded-2xl border border-white/10 p-3 space-y-2">
        <div className="text-sm font-medium">Hammadde Tüket</div>
        <div className="flex items-center gap-2">
          <input value={rmSku} onChange={e=>setRmSku(e.target.value)} placeholder="RM SKU"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setRmSku(v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <input value={rmQty} onChange={e=>setRmQty(Number(e.target.value||0))} placeholder="Qty" inputMode="numeric"
                   className="w-full px-3 py-2 rounded bg-white/10"/>
          </div>
          <div className="flex items-center gap-2">
            <input value={rmLoc} onChange={e=>setRmLoc(e.target.value)} placeholder={`Lokasyon (def: ${wo.wipLoc||"WIP"})`}
                   className="flex-1 px-3 py-2 rounded bg-white/10"/>
            <ScanFill onFill={(v)=>setRmLoc(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
          </div>
        </div>
        <button onClick={issueRM} disabled={busy || !rmSku || !rmQty} className="w-full py-3 rounded bg-amber-700 disabled:bg-amber-900/60">
          {busy? "İşleniyor…" : "Tüketimi Yaz"}
        </button>
      </div>

      {/* WIP Transfer (hızlı park/ara depo) */}
      <div className="rounded-2xl border border-white/10 p-3 space-y-2">
        <div className="text-sm font-medium">WIP Transfer</div>
        <div className="flex items-center gap-2">
          <input value={toLoc} onChange={e=>setToLoc(e.target.value)} placeholder={`TO (def: ${wo.fgLoc||"FG"})`}
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setToLoc(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <button onClick={moveWIP} disabled={busy || !toLoc} className="w-full py-3 rounded bg-white/10">
          WIP → {toLoc || "??"}
        </button>
      </div>
    </div>
  );
}
