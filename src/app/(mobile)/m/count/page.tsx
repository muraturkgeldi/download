"use client";
import { useMemo, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import ScanFill from "@/components/ScanFill";
import { app } from "@/lib/firebase/config";

type Line = { sku:string; loc:string; counted:number };

export default function CycleCount(){
  const [loc,setLoc]=useState("");         // sayım yapılan lokasyon
  const [sku,setSku]=useState("");         // taranan sku
  const [qty,setQty]=useState<string>(""); // taranan miktar (opsiyonel; +1 default)
  const [lines,setLines]=useState<Record<string,Line>>({});
  const [sessionId,setSessionId]=useState("");
  const [locked,setLocked]=useState(false);


  async function lock(){
    const call = httpsCallable(getFunctions(app), "lockCountLoc");
    await call({ sessionId, loc });
    setLocked(true); alert("Lokasyon kilitlendi");
  }

  async function postToSessionIfAny(skuVal:string, locVal:string, counted:number){
    if (!sessionId) return;
    const call = httpsCallable(getFunctions(app), "postCountLineToSession");
    await call({ sessionId, sku: skuVal, loc: locVal, countedQty: counted });
  }

  async function addScan() {
    const key = `${sku.trim().toUpperCase()}__${loc.trim().toUpperCase()}`;
    if (!sku || !loc) return;
    const add = qty ? Number(qty) : 1;
    setLines(prev=>{
      const cur = prev[key] || { sku: sku.trim().toUpperCase(), loc: loc.trim().toUpperCase(), counted:0 };
      return { ...prev, [key]: { ...cur, counted: cur.counted + add } };
    });
    
    await postToSessionIfAny(sku.trim().toUpperCase(), loc.trim().toUpperCase(), add);

    setQty("");
    if (navigator.vibrate) navigator.vibrate(8);
  }

  async function postOne(k:string){
    const ln = lines[k]; if (!ln) return;
    const call = httpsCallable(getFunctions(app), "postCycleLine");
    const res:any = await call({ sku: ln.sku, loc: ln.loc, countedQty: ln.counted });
    alert(`Post: ${ln.sku}@${ln.loc} • delta ${res.data.delta}`);
  }

  async function postAll(){
    for (const k of Object.keys(lines)) { await postOne(k); }
    setLines({});
    alert("Tüm sayım gönderildi");
  }

  const list = useMemo(()=> Object.values(lines), [lines]);

  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Sayım (Cycle Count)</div>
        <input value={sessionId} onChange={e=>setSessionId(e.target.value)} placeholder="Session ID (ops.)"
               className="col-span-2 w-full px-3 py-2 rounded bg-white/10"/>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="Lokasyon (tara)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setLoc(v.startsWith("LOC:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <button onClick={lock} disabled={!sessionId || !loc || locked} className="px-3 py-2 rounded bg-white/10">
          {locked? "Kilit Alındı":"Lokasyonu Kilitle"}
        </button>
        <div className="flex items-center gap-2">
          <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU (tara)"
                 className="flex-1 px-3 py-2 rounded bg-white/10"/>
          <ScanFill onFill={(v)=>setSku(v.startsWith("SKU:")? v.slice(4).toUpperCase(): v.toUpperCase())}/>
        </div>
        <input value={qty} onChange={e=>setQty(e.target.value)} placeholder="+Adet (boşsa +1)" inputMode="numeric"
               className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={addScan} className="col-span-2 px-3 py-2 rounded bg-white/10">Ekle</button>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="text-left px-2 py-1">SKU</th><th className="text-left">Loc</th><th className="text-right px-2 py-1">Counted</th><th className="w-24"></th></tr></thead>
          <tbody>
            {list.map(l=>(
              <tr key={`${l.sku}__${l.loc}`} className="border-t border-white/10">
                <td className="px-2 py-1">{l.sku}</td>
                <td>{l.loc}</td>
                <td className="px-2 py-1 text-right">{l.counted}</td>
                <td className="px-2 py-1 text-right">
                  <button onClick={()=>postOne(`${l.sku}__${l.loc}`)} className="px-2 py-1 rounded bg-emerald-600">Post</button>
                </td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-white/60">Henüz satır yok</td></tr>}
          </tbody>
        </table>
      </div>

      {list.length>0 && <button onClick={postAll} className="w-full py-3 rounded bg-emerald-600">Tümünü Post Et</button>}
    </div>
  );
}
