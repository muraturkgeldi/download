"use client";
import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";
import { zplPackage } from "@/lib/labels";

type Comp = { sku:string; qty:number };

export default function PackPage(){
  const [kitSku,setKitSku]=useState("");
  const [qty,setQty]=useState<string>("1");
  const [kit,setKit]=useState<{components:Comp[]}|null>(null);
  const [scanMode,setScanMode]=useState<"kit"|"comp"|"locFrom"|"locTo">("comp");
  const [fromLoc,setFromLoc]=useState("PACKING");
  const [toLoc,setToLoc]=useState("PACK");
  const [camId,setCamId]=useState<string|null>(null);
  const [counts,setCounts]=useState<Record<string,number>>({});
  const [lastPkg,setLastPkg] = useState<string|null>(null);

  useEffect(()=>{ setKit(null); setCounts({}); },[kitSku, qty]);

  async function loadKit(){
    if (!kitSku) return;
    const s = await getDoc(doc(db,"kits", kitSku.trim().toUpperCase()));
    if (s.exists()) setKit(s.data() as any); else { setKit(null); alert("Kit bulunamadı"); }
  }

  const plan:Comp[] = useMemo(()=>{
    const n = Math.max(1, Number(qty||"1"));
    return (kit?.components||[]).map(c=>({ sku:c.sku, qty: c.qty * n }));
  },[kit, qty]);

  function onScan(val:string){
    const v = val.trim().toUpperCase();
    if (scanMode==="kit") { setKitSku(v); return; }
    if (scanMode==="locFrom") { setFromLoc(v.startsWith("LOC:")? v.slice(4): v); return; }
    if (scanMode==="locTo") { setToLoc(v.startsWith("LOC:")? v.slice(4): v); return; }
    // comp
    const sku = v.startsWith("SKU:")? v.slice(4) : v;
    setCounts(prev=>({ ...prev, [sku]: (prev[sku]||0) + 1 }));
    if (navigator.vibrate) navigator.vibrate(10);
  }

  const allOk = useMemo(()=>{
    return plan.length>0 && plan.every(c => (counts[c.sku]||0) >= c.qty);
  },[plan, counts]);

  async function createPkg(){
    const call = httpsCallable(getFunctions(), "createPackage");
    const r:any = await call({ kitSku:kitSku.trim().toUpperCase(), qty:Number(qty||"1"), compFromLoc:fromLoc.trim().toUpperCase(), kitToLoc:toLoc.trim().toUpperCase() });
    alert("Paket oluşturuldu");
    setLastPkg(r.data.packageId);
    setCounts({});
    
    const ip = localStorage.getItem("printer_ip") || prompt("Yazıcı IP (opsiyonel)");
    if (ip){
      const zpl = zplPackage(r.data.packageId, kitSku.trim().toUpperCase(), Number(qty||1), plan);
      await fetch("/api/label/print", { method:"POST", body: JSON.stringify({ ip, data: zpl })});
    }
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Paketleme</div>

      <div className="grid grid-cols-2 gap-2">
        <input value={kitSku} onChange={e=>setKitSku(e.target.value)} placeholder="Kit SKU" className="px-3 py-2 rounded bg-white/10"/>
        <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Adet" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input value={fromLoc} onChange={e=>setFromLoc(e.target.value)} placeholder="Bileşen FROM (QR: LOC:...)" className="px-3 py-2 rounded bg-white/10"/>
        <input value={toLoc} onChange={e=>setToLoc(e.target.value)} placeholder="Kit TO (QR: LOC:...)" className="px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="flex gap-2 text-xs">
        <button onClick={loadKit} className="px-2 py-1 rounded bg-white/10">Kit Yükle</button>
        <select value={scanMode} onChange={e=>setScanMode(e.target.value as any)} className="px-2 py-1 rounded bg-white/10">
          <option value="comp">Bileşen Tara</option>
          <option value="kit">Kit Tara</option>
          <option value="locFrom">FROM Tara</option>
          <option value="locTo">TO Tara</option>
        </select>
      </div>

      <ProBarcodeScanner deviceId={camId} setDeviceId={setCamId} inset={0.18} onDetected={onScan} sampleMs={120} successPauseMs={350}/>

      {/* plan ve ilerleme */}
      {plan.length>0 && (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-white/5"><tr><th className="text-left px-2 py-1">SKU</th><th>Plan</th><th>Okunan</th></tr></thead>
            <tbody>
              {plan.map(c=>(
                <tr key={c.sku} className="border-t border-white/10">
                  <td className="px-2 py-1">{c.sku}</td>
                  <td className="text-center">{c.qty}</td>
                  <td className={`text-center ${ (counts[c.sku]||0) >= c.qty ? "text-emerald-400":"text-white"}`}>
                    {counts[c.sku]||0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button onClick={createPkg} disabled={!allOk} className="w-full py-3 rounded bg-emerald-600 disabled:bg-emerald-900/60">
        Paketi Oluştur
      </button>

      {lastPkg && (
        <a href={`/api/packages/${lastPkg}/label`} target="_blank"
            className="block text-center mt-2 text-xs underline">Etiketi PDF olarak aç</a>
      )}
    </div>
  );
}
