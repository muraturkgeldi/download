"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { compareLoc } from "@/lib/locationOrder";
import { postMovementsBulk } from "@/lib/stock";

type Request = { id:string; code:string; date:string; status:string; lines:{ sku:string; qty:number; from?:string }[] };
type Option = "picking" | "putaway";

export default function TaskWizard(){
  const [reqs, setReqs] = useState<Request[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [mode, setMode] = useState<Option>("picking");
  const [busy, setBusy] = useState(false);

  useEffect(()=>{ (async ()=>{
    const s = await getDocs(collection(db,"requests"));
    setReqs(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  })(); }, []);

  const shown = useMemo(()=> reqs.filter(r=>r.status!=="done"), [reqs]);

  const toggle = (id:string)=> setSel(x => x.includes(id) ? x.filter(i=>i!==id) : [...x, id]);

  const generate = async () => {
    if (!sel.length) return alert("Talep seçin");
    setBusy(true);
    try {
      // Seçilen taleplerden satırları topla
      const lines: {reqId:string; reqCode:string; sku:string; qty:number; from?:string}[] = [];
      for (const r of shown.filter(x=>sel.includes(x.id))) {
        for (const l of (r.lines||[])) {
          lines.push({ reqId:r.id, reqCode:r.code, sku:l.sku, qty:Number(l.qty||0), from:l.from });
        }
      }
      // SKU+from bazında birleştir
      const map = new Map<string, {reqCodes:Set<string>, sku:string; qty:number; from?:string}>();
      for (const l of lines) {
        const key = `${l.sku}|${l.from||""}`;
        const cur = map.get(key) || { reqCodes:new Set<string>(), sku:l.sku, qty:0, from:l.from };
        cur.qty += l.qty; cur.reqCodes.add(l.reqCode);
        map.set(key, cur);
      }
      // Sıralı görevler üret
      const tasks = Array.from(map.values()).sort((a,b)=>compareLoc(a.from, b.from));

      for (const t of tasks) {
        await addDoc(collection(db, mode==="picking"?"picking_tasks":"putaway_tasks"), {
          code: `${mode==="picking"?"PICK":"PUT"}-${Date.now()}-${Math.floor(Math.random()*900+100)}`,
          reqCode: Array.from(t.reqCodes).join(","),
          sku: t.sku,
          qty: t.qty,
          from: mode==="picking" ? (t.from || null) : null,
          to:   mode==="picking" ? null : (t.from || null), // putaway örnek
          status: "pending",
          date: new Date().toISOString().slice(0,10),
          priority: null,
        });
      }
      alert(`${tasks.length} görev üretildi.`);
    } finally { setBusy(false); }
  };

  return (
    <div className="w-full h-full p-3 text-sm space-y-3">
      <div className="flex items-center gap-2">
        <div className="font-medium text-lg">Görev Sihirbazı</div>
        <select value={mode} onChange={e=>setMode(e.target.value as Option)}
                className="ml-auto bg-white/5 border border-white/10 rounded px-2 py-1">
          <option value="picking">Picking</option>
          <option value="putaway">Putaway</option>
        </select>
        <button onClick={generate} disabled={busy} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500">
          {busy?"Üretiliyor…":"Görev Üret"}
        </button>
      </div>

      <div className="text-xs text-white/60">Açık talepler</div>
      <div className="max-h-[70vh] overflow-auto rounded-2xl border border-white/10">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th></th><th>Kod</th><th>Tarih</th><th>Durum</th><th>Satır</th></tr></thead>
          <tbody>
            {shown.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-2"><input type="checkbox" checked={sel.includes(r.id)} onChange={()=>toggle(r.id)} /></td>
                <td className="px-2">{r.code}</td>
                <td className="px-2">{r.date}</td>
                <td className="px-2">{r.status}</td>
                <td className="px-2">{r.lines?.length ?? 0}</td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={5} className="py-6 text-center text-white/60">Açık talep yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
