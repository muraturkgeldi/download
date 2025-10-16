"use client";
import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { enqueue } from "@/lib/offlineQueue";
import { app } from "@/lib/firebase/config";

export default function PackRun(){
  const [packageId,setPackageId]=useState<string>("");
  const [pkgLoc,setPkgLoc]=useState<string>("");
  const [fromLoc,setFromLoc]=useState("STAGE");
  const [sku,setSku]=useState(""); const [qty,setQty]=useState("1");
  const [seal,setSeal]=useState("");

  async function start(){
    const call = httpsCallable(getFunctions(app),"startPackage");
    const r:any = await call({ fromLoc });
    setPackageId(r.data.packageId); setPkgLoc(r.data.pkgLoc);
  }
  async function add(){
    if (!packageId) return alert("Önce paket başlat");
    await enqueue("addToPackage", { packageId, sku: sku.trim().toUpperCase(), qty: Number(qty||0), fromLoc: fromLoc.trim().toUpperCase() });
    setSku(""); setQty("1"); if (navigator.vibrate) navigator.vibrate(8);
  }
  async function closePkg(){
    await enqueue("closePackage", { packageId, sealCode: seal||null });
  }
  async function shipPkg(){
    const to = prompt("Hedef lokasyon", "INTRANSIT") || "INTRANSIT";
    const call = httpsCallable(getFunctions(app),"shipPackage");
    const r:any = await call({ packageId, toLoc: to });
    alert("Sevk edildi: "+r.data.shipmentId);
  }

  async function printPkgZPL(){
    const ip = localStorage.getItem("printer_ip") || prompt("Yazıcı IP");
    if (!ip || !packageId) return;
    const zpl = await (await fetch(`/api/zpl/package/${packageId}`)).text();
    await fetch("/api/print/queue", { method:"POST", body: JSON.stringify({ type:"zpl", payload:zpl, printerIp:ip }) });
    alert("Kuyruğa eklendi");
  }


  useEffect(()=>{ if(!packageId) start(); },[packageId]);

  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Paketleme (Multi-SKU)</div>
      <div className="text-xs text-white/70">PKG: {packageId || "—"} • LOC: {pkgLoc || "—"}</div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <input value={fromLoc} onChange={e=>setFromLoc(e.target.value)} placeholder="FROM (örn STAGE)" className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setFromLoc(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <div className="flex items-center gap-2">
          <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU tara" className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setSku(v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Qty" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={add} className="px-3 py-2 rounded bg-white/10">Pakete Ekle</button>

        <input value={seal} onChange={e=>setSeal(e.target.value)} placeholder="Seal (ops)" className="col-span-2 px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <a className="px-3 py-2 text-center rounded bg-white/10" target="_blank" href={packageId? `/api/packages/${packageId}/label`:"#"}>PDF</a>
        <button onClick={printPkgZPL} className="px-3 py-2 rounded bg-white/10">ZPL</button>
        <button onClick={closePkg} className="px-3 py-2 rounded bg-amber-700">Kapat</button>
        <button onClick={shipPkg}  className="col-span-3 px-3 py-2 rounded bg-emerald-600">Sevk Et</button>
      </div>
    </div>
  );
}
