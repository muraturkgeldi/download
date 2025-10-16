"use client";
import { collection, doc, onSnapshot, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db, auth } from "@/lib/firebase/config";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import ScanFill from "@/components/ScanFill";
import { getFunctions, httpsCallable } from "firebase/functions";
import { speak } from "@/lib/voice";
import { useProximity } from "@/hooks/useProximity";
import { locToPoint } from "@/lib/locationMap";
import { useVoiceCmd } from "@/hooks/useVoiceCmd";
import { app } from "@/lib/firebase/config";
import { alertOK, alertBad, eqBarcode } from "@/lib/alerts";
import { useScanFlow } from "@/hooks/useScanFlow";
import Toggle from "@/components/Toggle";
import Tour from "@/components/Tour";
import HelpMenu from "@/components/HelpMenu";


export default function PickBatchRun(){
  const { batchId } = useParams() as { batchId:string };
  const [rows,setRows]=useState<any[]>([]);
  const [scan,setScan]=useState("");
  const prevId = useRef<string|null>(null);
  const [assignedOnly,setAssignedOnly]=useState<boolean>(()=> localStorage.getItem("pb_assigned_only")==="1");
  const [voice,setVoice]=useState<boolean>(()=> localStorage.getItem("pb_voice")==="1");
  const [prox,setProx]=useState<boolean>(()=> localStorage.getItem("pb_prox")==="1");
  const flow = useScanFlow();
  
  // Toggle state’lerini kalıcı yap
  useEffect(()=>{ localStorage.setItem("pb_assigned_only", assignedOnly?"1":"0"); },[assignedOnly]);
  useEffect(()=>{ localStorage.setItem("pb_voice", voice?"1":"0"); },[voice]);
  useEffect(()=>{ localStorage.setItem("pb_prox", prox?"1":"0"); },[prox]);


  // Mock user location for proximity testing
  const [userLoc, setUserLoc] = useState<{x: number, y: number} | null>({ x: 0, y: 0 });

  // Sorgu: sadece bana atanmışlar toggle’ı
  useEffect(()=> {
    const base = [ where("batchId","==", batchId) ] as any[];
    if (assignedOnly) base.push(where("assignee","==", auth.currentUser?.uid || "__"));
    const q = query(collection(db,"pick_tasks"), ...(base as any));
    return onSnapshot(q, s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))));
  },[batchId, assignedOnly]);


  const next = useMemo(()=> rows.find(r=>r.status==="batched"||r.status==="assigned"),[rows]);
  
  // Yakınlık uyarısı toggle’ı (aktifse çalışsın)
  const nextLocPoint = useMemo(() => prox ? locToPoint(next?.from) : null, [next, prox]);
  const userLocForProx = prox ? userLoc : null;
  const near = useProximity(nextLocPoint, userLocForProx);

  function onScanInput(value:string, task:any){
    const v = value.trim().toUpperCase();
    if (flow.state==="NEED_LOC"){
      if (!eqBarcode(v, task.from)) return alertBad("Önce doğru LOKASYON okut");
      flow.scanLoc(v); alertOK("Lokasyon okundu");
    } else if (flow.state==="NEED_SKU"){
      if (!eqBarcode(v, task.sku)) return alertBad("Yanlış SKU");
      flow.scanSku(v); alertOK("SKU okundu — hazır");
    }
  }
  
  async function complete(task:any){
    if (flow.state!=="READY") return alertBad("Önce LOC ve SKU okut");
    const q = Number(prompt("Miktar?", task.qty) || "0");
    if (q <= 0) return;
    const call = httpsCallable(getFunctions(app), "completePickingTask");
    await call({ taskId: task.id, doneQty: q, stageLoc: "STAGE" });
    alertOK("Tamamlandı");
    speak("Tamamlandı. Sıradaki lokasyona ilerleyin.");
    flow.reset();
  }


  // Sesli komut toggle’ı
  useVoiceCmd(voice, {
    onSave: ()=> next && complete(next),
    onNext: ()=> next && claim(next),
    onCancel: ()=> setScan("")
  });

  useEffect(() => {
    if(near) {
        speak("Lokasyona ulaştınız.");
    }
  }, [near]);
  
  useEffect(()=>{
    // route veya sıradaki satır değişince anons et
    const current = next?.id || null;
    if (current && current!==prevId.current){
      prevId.current = current;
      const phrase = `Sıradaki: ${next.from}. Ürün: ${next.sku}. Adet: ${next.qty}.`;
      speak(phrase); // sesli yönerge
    }
  },[next]);

  async function claim(r:any){
    await updateDoc(doc(db,"pick_tasks", r.id), { status:"assigned", assignee: auth.currentUser?.uid });
  }

  function validateScan(r:any){
    if (!eqBarcode(scan, r.sku)) { alertBad("Yanlış SKU"); return false; }
    return true;
  }

  return (
    <div className="p-4 space-y-3 text-sm">
        <Tour id="pick_v1" steps={[
            { selector:"#pick-toolbar", title:"Filtre & Yardımcılar", text:"Sadece bana / Sesli komut / Yakınlık uyarısı." },
            { selector:"#pick-next",    title:"Sıradaki Satır",        text:"Rota optimizasyonuna göre ilk görev.", media:{ type:"img", src:"/docs/pick-rotate.gif" } },
            { selector:"#pick-confirm", title:"Tamamlama",             text:"Scan doğrulaması sonrası kaydet." }
        ]}/>
        <HelpMenu tourIds={["pick_v1"]}/>

      <div id="pick-toolbar" className="flex items-center gap-2">
        <div className="text-base font-semibold">Pick — Batch {batchId}</div>
        <Toggle checked={assignedOnly} onChange={setAssignedOnly} label="Sadece Bana" />
        <Toggle checked={voice}        onChange={setVoice}        label="Sesli Komut" />
        <Toggle checked={prox}         onChange={setProx}         label="Yakınlık Uyarısı" />
      </div>

       <div className="text-xs text-white/50 space-y-1">
        <div>Proximity Test:</div>
        <div className="flex gap-2">
            X: <input type="range" min="0" max="20" value={userLoc?.x || 0} onChange={e => setUserLoc(l => ({...(l || {y:0}), x: Number(e.target.value)}))} /> {userLoc?.x}
        </div>
        <div className="flex gap-2">
            Y: <input type="range" min="0" max="20" value={userLoc?.y || 0} onChange={e => setUserLoc(l => ({...(l || {x:0}), y: Number(e.target.value)}))} /> {userLoc?.y}
        </div>
       </div>

       <div className="flex items-center gap-2">
        <input value={scan} onChange={e=>{
            const val=e.target.value; setScan(val);
            if (val.endsWith("\n")){ onScanInput(val.replace(/\n$/,""), next); setScan(""); }
          }}
          placeholder="Önce LOC sonra SKU"
          className="w-full px-3 py-2 rounded bg-white/10"/>
        <ScanFill onFill={(v) => { onScanInput(v, next); }}/>
      </div>

      <div id="pick-next" className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">FROM</th><th>SKU</th><th>QTY</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.from}</td><td className="text-center">{r.sku}</td><td className="text-center">{r.qty}</td>
                <td className="px-2 py-1 text-right">
                  {r.status==="batched" && <button onClick={()=>claim(r)} className="px-2 py-1 rounded bg-amber-700">Al</button>}
                  {r.status!=="done"   && <button id="pick-confirm" onClick={()=>complete(r)} className="ml-2 px-2 py-1 rounded bg-emerald-600">Tamamla</button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-white/60">Satır yok</td></tr>}
          </tbody>
        </table>
      </div>

      {next && <div className="text-xs text-white/70">Sıradaki: {next.from} • {next.sku} • {next.qty}</div>}
    </div>
  );
}
