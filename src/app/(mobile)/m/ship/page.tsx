"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";
import ScanFill from "@/components/ScanFill";
import { enqueue } from "@/lib/offlineQueue";

type Row = { sku:string; loc:string; qty:number };

export default function ShipPage(){
  const [rows,setRows]=useState<Row[]>([]);
  const [sku,setSku]=useState(""); const [qty,setQty]=useState<string>("");
  const [toLoc,setToLoc]=useState("SHIP"); const [shipmentId,setShipmentId]=useState("");

  useEffect(()=> onSnapshot(query(collection(db,"stock_balance"), where("loc","==","STAGE")),
    s=> setRows(s.docs.map(d=>d.data() as any)) ), []);

  const stageQty = useMemo(()=>{
    const key = sku.trim().toUpperCase();
    const r = rows.find(x=>x.sku===key); return r? r.qty : 0;
  },[rows, sku]);

  async function ship(){
    const n = Number(qty||0); if (!sku || n<=0) return alert("SKU/Qty");
    if (n > stageQty) return alert(`STAGE elde ${stageQty} var`);
    const res:any = await enqueue("shipFromStage", { sku: sku.trim().toUpperCase(), qty:n, stageLoc:"STAGE", toLoc: toLoc?.trim()||null, shipmentId: shipmentId||null });
    if (!shipmentId) setShipmentId(res.data.shipmentId);
    setQty("");
    alert("Sevk yazıldı (kuyruğa eklendi)");
  }

  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Sevkiyat (STAGE → {toLoc || "—"})</div>

      <div className="rounded-2xl border border-white/10">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="text-left px-2 py-1">SKU</th><th className="text-right px-2 py-1">STAGE Qty</th></tr></thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td>
                <td className="px-2 py-1 text-right">{r.qty}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={2} className="px-2 py-6 text-center text-white/60">STAGE boş</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU (tara)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setSku(v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="Miktar" inputMode="numeric"
               className="px-3 py-2 rounded bg-white/10"/>
        <div className="flex items-center gap-2 col-span-2">
          <input value={toLoc} onChange={e=>setToLoc(e.target.value)} placeholder="TO (örn. INTRANSIT/SHIP)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setToLoc(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <input value={shipmentId} onChange={e=>setShipmentId(e.target.value)} placeholder="Shipment ID (ops.)"
               className="col-span-2 px-3 py-2 rounded bg-white/10"/>
      </div>

      <button onClick={ship} className="w-full py-3 rounded bg-emerald-600">Sevk Et</button>
    </div>
  );
}
