"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

type Row = { sku:string; qty:number; lot?:string; serials?:string[]; containerId?:string };
export default function ASNImport(){
  const [csv,setCsv]=useState(""); const [rows,setRows]=useState<Row[]>([]);
  const [auto,setAuto]=useState(true); const [supplier,setSupplier]=useState("");

  function parse(){
    const out:Row[] = [];
    const lines = csv.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
    for (const l of lines){
      // format: sku,qty,lot?,serials?; serials ; ile ayrılmış olabilir
      const parts = l.split(",").map(x=>x.trim());
      const sku = (parts[0]||"").toUpperCase();
      const qty = Number(parts[1]||0);
      const lot = parts[2]?.toUpperCase() || undefined;
      const serials = parts[3] ? parts[3].split(";").map(s=>s.trim().toUpperCase()) : undefined;
      const containerId = parts[4]?.toUpperCase() || undefined;
      if (sku && qty>0) out.push({ sku, qty, lot, serials, containerId });
    }
    setRows(out);
  }

  async function submit(){
    const call = httpsCallable(getFunctions(app), "importASN");
    const r:any = await call({ supplier: supplier||null, autoReceive: auto, rows });
    alert(`ASN: ${r.data.asnId} oluşturuldu ${auto? "ve RCV'e alındı": ""}`);
    setRows([]); setCsv("");
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">ASN CSV İçe Aktar</div>
      <textarea value={csv} onChange={e=>setCsv(e.target.value)} rows={8}
        placeholder={"sku,qty,lot(optional),serial1;serial2(optional),containerId(optional)\nFG-100,10,LOT-1,,CONT-001"}
        className="w-full px-3 py-2 rounded bg-white/10 font-mono" />
      <div className="flex gap-2 items-center">
        <input value={supplier} onChange={e=>setSupplier(e.target.value)} placeholder="Tedarikçi (ops)" className="px-3 py-2 rounded bg-white/10"/>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Auto-Receive (RCV)</label>
        <button onClick={parse} className="px-3 py-2 rounded bg-white/10">Önizle</button>
        <button onClick={submit} disabled={!rows.length} className="px-3 py-2 rounded bg-emerald-600">İçe Aktar</button>
      </div>
      {!!rows.length && (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">SKU</th><th>Qty</th><th>LOT</th><th>Serials</th><th>Container</th></tr></thead>
            <tbody>{rows.map((r,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2 py-1">{r.sku}</td><td className="text-center">{r.qty}</td>
                <td>{r.lot||"—"}</td><td className="truncate max-w-[240px]">{(r.serials||[]).join(";")||"—"}</td>
                <td>{r.containerId||"—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
