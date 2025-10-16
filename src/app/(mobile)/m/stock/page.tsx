"use client";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type Row = { sku:string; loc:string; qty:number };

export default function StockQuery(){
  const [sku,setSku] = useState("");
  const [loc,setLoc] = useState("");
  const [rows,setRows] = useState<Row[]>([]);
  const [loading,setLoading] = useState(false);

  useEffect(()=>{ setRows([]); },[]);

  function run(){
    setLoading(true);
    const c = collection(db, "stock_balance");
    let q:any = c;
    if (sku) q = query(q, where("sku","==", sku.trim().toUpperCase()));
    if (loc) q = query(q, where("loc","==", loc.trim().toUpperCase()));
    return onSnapshot(q, s=>{
      const r:Row[] = s.docs.map(d=>d.data() as any);
      setRows(r); setLoading(false);
    });
  }

  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold mb-2">SKU Sorgula</div>
      <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU / Barkod"
             className="w-full px-3 py-2 rounded bg-white/10" />
      <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="Lokasyon (opsiyonel)"
             className="w-full px-3 py-2 rounded bg-white/10" />
      <button onClick={run} className="w-full py-3 rounded bg-emerald-600">Sorgula</button>

      {loading && <div className="text-sm text-white/70">Yükleniyor…</div>}
      {!!rows.length && (
        <div className="divide-y divide-white/10 rounded-xl overflow-hidden border border-white/10">
          {rows.map((r,i)=>(
            <div key={i} className="px-3 py-2 text-sm flex justify-between">
              <div><b>{r.sku}</b> — {r.loc}</div>
              <div>{r.qty}</div>
            </div>
          ))}
        </div>
      )}
      {!loading && !rows.length && <div className="text-white/50 text-sm">Kayıt yok.</div>}
    </div>
  );
}
