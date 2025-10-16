"use client";
import { collection, onSnapshot, query, where, doc, updateDoc } from "firebase/firestore";
import { db, app } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useMemo, useRef, useState } from "react";
import Toggle from "@/components/Toggle";
import { alertBad, alertOK } from "@/lib/alerts";
import { useScanFlow } from "@/hooks/useScanFlow"; // LOC→SKU state machine
import Tour from "@/components/Tour";
import HelpMenu from "@/components/HelpMenu";

export default function Putaway({ params }:{ params:{ waveId:string }}){
  const waveId=params.waveId;
  const [rows,setRows]=useState<any[]>([]);
  const [scan,setScan]=useState("");

  // ⬇️ Toggles (kalıcı):
  const [autoSuggest,setAutoSuggest]=useState<boolean>(()=> localStorage.getItem("pa_auto")==="1");
  const [useMultiDrop,setUseMultiDrop]=useState<boolean>(()=> localStorage.getItem("pa_multi")==="1");
  const [enforceLocSku,setEnforceLocSku]=useState<boolean>(()=> localStorage.getItem("pa_enforce")!=="0");
  useEffect(()=>{ localStorage.setItem("pa_auto",  autoSuggest?"1":"0"); },[autoSuggest]);
  useEffect(()=>{ localStorage.setItem("pa_multi", useMultiDrop?"1":"0"); },[useMultiDrop]);
  useEffect(()=>{ localStorage.setItem("pa_enforce", enforceLocSku?"1":"0"); },[enforceLocSku]);

  useEffect(()=> onSnapshot(
    query(collection(db,"putaway_tasks"), where("waveId","==", waveId)),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))
  ),[waveId]);

  const next = useMemo(()=> rows.find(r=> r.status!=="done"),[rows]);

  // LOC→SKU zorunluluk akışı
  const flow = useScanFlow();

  // API helpers
  const fn = getFunctions(app);
  const callSuggest = httpsCallable(fn,"suggestPutaway");
  const callSuggestMulti = httpsCallable(fn,"suggestPutawayMulti");
  const callComplete = httpsCallable(fn,"putawayComplete");
  const callSplit = httpsCallable(fn,"splitPutawayTask");

  // ⬇️ Otomatik öneri: yeni "next" değiştiğinde ve to boşsa
  const lastAuto = useRef<string>("");
  useEffect(()=>{ (async()=>{
    if (!next || !autoSuggest || next.to || lastAuto.current===next.id) return;
    const r:any = await callSuggest({ sku: next.sku, qty: next.qty });
    await updateDoc(doc(db,"putaway_tasks", next.id), { to: r.data.to });
    lastAuto.current = next.id;
  })().catch(()=>{}); },[next, autoSuggest, callSuggest]);

  // ⬇️ Multi-Drop akışı (tek tıkla parçala)
  async function doMultiDrop(){
    if (!next) return;
    const sug:any = await callSuggestMulti({ sku: next.sku, qty: next.qty });
    if (!sug.data?.drops?.length) return alertBad("Uygun kapasite yok");
    const ok = confirm(`${sug.data.drops.length} hedefe bölünsün mü?`);
    if (!ok) return;
    await callSplit({ taskId: next.id });
    alertOK("Görev bölündü");
  }

  // Manuel öner & tamamla
  async function suggest(){ if(!next) return; const r:any=await callSuggest({ sku: next.sku, qty: next.qty }); await updateDoc(doc(db,"putaway_tasks", next.id), { to:r.data.to }); }
  async function complete(){
    if (!next) return;
    if (!next.to) return alertBad("Önce hedef LOC");
    if (enforceLocSku && flow.state!=="READY") return alertBad("Önce LOC ve SKU okut");
    await callComplete({ taskId: next.id, qty: next.qty, __opId: `PA:${next.id}:${Date.now()}` });
    alertOK("Putaway tamam"); flow.reset();
  }

  // Barkod giriş alanı (LOC→SKU sıralı)
  function onScan(val:string){
    const v = val.trim().toUpperCase();
    if (!next) return;
    if (flow.state==="NEED_LOC"){ if (v!==String(next.from).toUpperCase()) return alertBad("Yanlış lokasyon"); flow.scanLoc(v); return alertOK("Lokasyon okundu"); }
    if (flow.state==="NEED_SKU"){ if (v!==String(next.sku).toUpperCase())  return alertBad("Yanlış SKU");       flow.scanSku(v);  return alertOK("SKU okundu"); }
  }

  return (
    <div className="p-4 space-y-3 text-sm">
      <Tour id="putaway_v1" steps={[
        { selector:"#pa-next-card",   title:"Görev Kartı", text:"Sıradaki SKU ve From→To lokasyonu.", media:{ type:"video", src:"/docs/putaway-flow.mp4" } },
        { selector:"#pa-auto-toggle", title:"Öneri",       text:"Açıksa hedef LOC otomatik atanır." },
        { selector:"#pa-scan",        title:"LOC→SKU",     text:"Önce LOC, sonra SKU okutma zorunlu akış." },
        { selector:"#pa-complete",    title:"Tamamlama",   text:"Doğrulamadan sonra kaydedin." }
      ]}/>
      <HelpMenu tourIds={["putaway_v1"]}/>

      <div className="flex items-center gap-2">
        <div className="text-lg font-semibold">Putaway — Wave {waveId}</div>
        <div id="pa-auto-toggle">
         <Toggle checked={autoSuggest} onChange={setAutoSuggest} label="Öneriyi Otomatik Uygula" />
        </div>
        <Toggle checked={useMultiDrop} onChange={setUseMultiDrop} label="Multi-Drop" />
        <Toggle checked={enforceLocSku} onChange={setEnforceLocSku} label="LOC→SKU Zorunlu" />
      </div>

      {next ? (
        <div id="pa-next-card" className="rounded-xl p-3 bg-white/5 space-y-2">
          <div>SKU: <b>{next.sku}</b> • QTY: <b>{next.qty}</b></div>
          <div>From: <b>{next.from}</b> → To: <b>{next.to || "—"}</b></div>
          <div className="flex gap-2">
            {!autoSuggest && <button onClick={suggest} className="px-3 py-2 rounded bg-white/10">Öner (TO)</button>}
            {useMultiDrop
              ? <button onClick={doMultiDrop} className="px-3 py-2 rounded bg-amber-600">Multi-Drop</button>
              : null}
            <button id="pa-complete" onClick={complete} className="px-3 py-2 rounded bg-emerald-600">Tamamla</button>
          </div>

          {enforceLocSku && (
            <input
              id="pa-scan"
              value={scan}
              onChange={e=>{
                const val=e.target.value; setScan(val);
                if (val.endsWith("\n")){ onScan(val.replace(/\n$/,"")); setScan(""); }
              }}
              placeholder={flow.state==="NEED_LOC"?"Lokasyon okut":"SKU okut"}
              className="w-full px-3 py-2 rounded bg-white/10"
            />
          )}
        </div>
      ) : <div className="opacity-70">Görev kalmadı</div>}
    </div>
  );
}
