
"use client";
import { useCallback, useState, useEffect } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { enqueue } from "@/lib/offlineQueue";
import { app } from "@/lib/firebase/config";
import { useScanErgo } from "@/hooks/useScanErgo";
import Tour from "@/components/Tour";
import HelpMenu from "@/components/HelpMenu";
import { getRole, watchRole } from "@/lib/authRole";
import { bus } from "@/lib/bus";

const ALLOWED = ["admin","supervisor","worker"];

export default function RcvPage(){
  const [role,setRole]=useState<string|null>(getRole());
  useEffect(()=>watchRole(setRole),[]);

  const [sku,setSku]=useState(""); const [qty,setQty]=useState("1");
  const [lot,setLot]=useState(""); const [serial,setSerial]=useState("");
  const [serials,setSerials]=useState<string[]>([]);
  const [containerId,setContainerId]=useState("");
  const [loc,setLoc]=useState("RCV");
  const [toLoc, setToLoc] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(()=>{ bus.emit("rcv:opened"); },[]);

  const handleTrigger = useCallback(()=>{
    const el = document.getElementById("sku") as HTMLInputElement|null;
    el?.focus();
  },[]);

  const { softTap } = useScanErgo(handleTrigger);

  function addSerial(){
    if (!serial.trim()) return;
    setSerials(v=>[...v, serial.trim().toUpperCase()]); setSerial("");
    if (navigator.vibrate) navigator.vibrate(8);
  }

  async function post(){
    const n = Number(qty||0); if (!sku || n<=0) return alert("SKU/Qty");
    setBusy(true);
    const newId = await enqueue("receiveToRCV", {
      sku: sku.trim().toUpperCase(),
      qty: n,
      lot: lot? lot.trim().toUpperCase(): null,
      serials: serials.length? serials : null,
      containerId: containerId? containerId.trim().toUpperCase(): null,
      loc: loc.trim().toUpperCase()
    });
    bus.emit("submit:ok", { screen:"RCV", id:newId });
    setSerials([]); setSerial(""); setLot(""); setContainerId(""); setQty("1"); setSku("");
    setBusy(false);
    alert("RCV alım yazıldı");
    try{ navigator.vibrate?.(30); }catch{}
  }

  async function suggest(){
    const call = httpsCallable(getFunctions(app),"suggestPutaway");
    const r:any = await call({ sku, qty:Number(qty||1) });
    setToLoc(r.data.to);
  }

  if (!role) return <div className="p-4 text-sm">Yükleniyor…</div>;
  if (!ALLOWED.includes(role)) return <div className="p-4">403 — erişim yok</div>;

  return (
    <div className='space-y-4'>
       <Tour id="rcv_v1" steps={[
        { selector:"#rcv-scan-sku-btn", title:"1) Barkod Tara", text:"ASN satırı veya ürün barkodunu okutun.", media:{ type:"img", src:"/docs/rcv-scan.gif" } },
        { selector:"#rcv-qty",      title:"2) Miktar Gir",  text:"Birimine göre miktarı girin (EA/KG)." },
        { selector:"#rcv-post",     title:"3) Kaydet",      text:"Offline kuyruğu destekler — internet gelince gönderilir.", placement:"top" }
       ]}/>
      <HelpMenu tourIds={["rcv_v1"]}/>

      <div className="text-lg font-semibold">Alım (RCV) — Lot/Seri</div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2 col-span-2">
          <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="LOC (RCV)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={v=>setLoc(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>

        <div className="flex items-center gap-2">
          <input id="sku" value={sku} onChange={(e)=>{
              setSku(e.target.value)
              bus.emit("scan:sku", { sku: e.target.value });
            }} placeholder="SKU tara"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <div id="rcv-scan-sku-btn">
            <ScanFill onFill={v=>{
                const skuVal = v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase();
                setSku(skuVal)
                bus.emit("scan:sku", { sku: skuVal });
            }}/>
          </div>
        </div>
        <input id="rcv-qty" value={qty} onChange={(e) => {
            setQty(e.target.value)
            bus.emit("form:filled", { field: "qty", value: e.target.value });
        }} placeholder="Qty" inputMode="numeric"
               className="px-3 py-2 rounded bg-white/10"/>

        <div className="flex items-center gap-2 col-span-2">
           <input value={toLoc} onChange={e=>setToLoc(e.target.value)} placeholder="Hedef Lokasyon"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
           <button onClick={suggest} className="px-3 py-2 rounded bg-white/10">Öner</button>
        </div>


        <input value={lot} onChange={e=>setLot(e.target.value)} placeholder="LOT (ops.)"
               className="col-span-2 px-3 py-2 rounded bg-white/10"/>

        <div className="flex items-center gap-2 col-span-2">
          <input value={serial} onChange={e=>setSerial(e.target.value)} placeholder="SERIAL tara (ops.)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={v=>setSerial(v.toUpperCase())}/>
          <button onClick={addSerial} className="px-3 py-2 rounded bg-white/10">Ekle</button>
        </div>

        {!!serials.length && (
          <div className="col-span-2 text-xs rounded-2xl border border-white/10 p-2">
            {serials.map((s,i)=><span key={i} className="inline-block mr-1 mb-1 px-2 py-0.5 rounded bg-white/10">{s}</span>)}
          </div>
        )}

        <input value={containerId} onChange={e=>setContainerId(e.target.value)} placeholder="Container ID (ops.)"
               className="col-span-2 px-3 py-2 rounded bg-white/10"/>
      </div>

      <div className="flex gap-2">
        <button onClick={softTap} className="px-3 py-2 rounded bg-white/10">Tetikle (🎯)</button>
        <button id="rcv-post" onClick={post} disabled={busy} className="px-3 py-2 rounded bg-emerald-600 disabled:opacity-50">
          {busy? "İşleniyor..." : "Kaydet"}
        </button>
      </div>
    </div>
  );
}
