"use client";
import { addDoc, collection, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useState } from "react";
import Link from "next/link";

export default function WONew(){
  const [sku,setSku]=useState(""); const [qty,setQty]=useState(""); 
  const [wipLoc,setWipLoc]=useState("WIP"); const [fgLoc,setFgLoc]=useState("FG");
  const [warn,setWarn]=useState<string|null>(null); const [busy,setBusy]=useState(false);

  async function create(){
    setWarn(null);
    const key = sku.trim().toUpperCase(); const n = Number(qty||0);
    if (!key || n<=0) return setWarn("SKU ve miktar gerekli");
    // Routing var mı?
    const r = await getDoc(doc(db,"routings", key));
    if (!r.exists()) setWarn("Uyarı: Bu SKU için routing bulunamadı. Yine de oluşturabilirsiniz.");
    setBusy(true);
    const ref = await addDoc(collection(db,"work_orders"), {
      code:`WO-${Date.now()}`, status:"open", curStepIdx:0,
      sku:key, fgQty:n, wipLoc:wipLoc.trim().toUpperCase(), fgLoc:fgLoc.trim().toUpperCase(),
      createdAt: new Date().toISOString()
    });
    setBusy(false);
    window.location.assign(`/d/wo/${ref.id}`);
  }

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="flex items-center gap-3">
        <div className="text-lg font-semibold">Üretim Emri Oluştur</div>
        <Link href="/d/wo" className="text-xs underline">Listeye dön</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 max-w-2xl">
        <div>
          <label className="text-xs text-white/70">FG SKU</label>
          <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="FG-1001"
                 className="w-full px-3 py-2 rounded bg-white/10"/>
        </div>
        <div>
          <label className="text-xs text-white/70">Miktar</label>
          <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="100" inputMode="numeric"
                 className="w-full px-3 py-2 rounded bg-white/10"/>
        </div>
        <div>
          <label className="text-xs text-white/70">WIP Lokasyonu</label>
          <input value={wipLoc} onChange={e=>setWipLoc(e.target.value)} placeholder="WIP"
                 className="w-full px-3 py-2 rounded bg-white/10"/>
        </div>
        <div>
          <label className="text-xs text-white/70">FG Lokasyonu</label>
          <input value={fgLoc} onChange={e=>setFgLoc(e.target.value)} placeholder="FG"
                 className="w-full px-3 py-2 rounded bg-white/10"/>
        </div>
      </div>

      {warn && <div className="text-xs text-amber-400">{warn}</div>}

      <button onClick={create} disabled={busy} className="px-4 py-2 rounded bg-emerald-600 disabled:bg-emerald-900/60">
        {busy? "Oluşturuluyor…" : "Oluştur"}
      </button>
    </div>
  );
}
