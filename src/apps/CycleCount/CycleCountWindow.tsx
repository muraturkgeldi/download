"use client";
import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { postMovement } from "@/lib/stock";

type CountLine = { sku: string; loc: string; sysQty: number; countedQty: number; diff?: number };
type CountDoc = {
  id?: string;
  code: string;
  date: string;
  status: "draft" | "approved" | "adjusted";
  lines: CountLine[];
  note?: string;
};

const EMPTY: CountDoc = {
  code: "",
  date: new Date().toISOString().slice(0,10),
  status: "draft",
  lines: [],
};

export default function CycleCountWindow() {
  const [items, setItems] = useState<CountDoc[]>([]);
  const [form, setForm] = useState<CountDoc>(EMPTY);
  const [editing, setEditing] = useState<CountDoc | null>(null);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = query(collection(db,"cycle_counts"), orderBy("date","desc"));
    const off = onSnapshot(q, (snap)=> setItems(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) }))));
    return ()=>off();
  }, []);

  const shown = useMemo(()=>{
    const t = filter.trim().toLowerCase();
    if (!t) return items;
    return items.filter(x=>x.code.toLowerCase().includes(t) || x.status.toLowerCase().includes(t));
  }, [items, filter]);

  const addLine = () => {
    setForm({ ...form, lines: [...form.lines, { sku: "", loc: "", sysQty: 0, countedQty: 0 }] });
  };

  const setLine = (i: number, k: keyof CountLine, v: any) => {
    const lines = [...form.lines];
    (lines[i] as any)[k] = v;
    lines[i].diff = (lines[i].countedQty ?? 0) - (lines[i].sysQty ?? 0);
    setForm({ ...form, lines });
  };

  const save = async () => {
    if (!form.code.trim()) return alert("Kod gerekli");
    setBusy(true);
    try {
      if (form.id) await updateDoc(doc(db,"cycle_counts",form.id), form);
      else await addDoc(collection(db,"cycle_counts"), form);
      setForm(EMPTY); setEditing(null);
    } finally { setBusy(false); }
  };

  const approve = async (row: CountDoc) => {
    if (!row.id) return;
    await updateDoc(doc(db,"cycle_counts",row.id), { status:"approved" });
  };

  const adjust = async (row: CountDoc) => {
    if (!row.id) return;
    if (!confirm(`${row.code} farklarını stoklara uygula?`)) return;
    for (const l of row.lines) {
      const diff = (l.countedQty ?? 0) - (l.sysQty ?? 0);
      if (diff === 0) continue;
      await postMovement({
        sku: l.sku,
        qty: diff,
        source: "cyclecount",
        ref: row.code,
      });
    }
    await updateDoc(doc(db,"cycle_counts",row.id), { status:"adjusted" });
    alert("Stok farkları ledger’a işlendi.");
  };

  const del = async (row: CountDoc) => {
    if (!row.id) return;
    if (!confirm(`${row.code} silinsin mi?`)) return;
    await deleteDoc(doc(db,"cycle_counts",row.id));
  };

  return (
    <div className="w-full h-full flex">
      {/* Sol Liste */}
      <div className="w-[55%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Ara (kod/durum)"
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"/>
          <button onClick={()=>{setForm(EMPTY);setEditing(null);}} className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500">Yeni</button>
        </div>
        <table className="w-full border-collapse">
          <thead className="text-left text-white/70"><tr><th className="py-2 pr-2">Kod</th><th className="py-2 pr-2">Tarih</th><th className="py-2 pr-2">Durum</th><th className="py-2 pr-2"></th></tr></thead>
          <tbody>
            {shown.map(r=>(
              <tr key={r.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{r.code}</td>
                <td className="py-2 pr-2">{r.date}</td>
                <td className="py-2 pr-2">{r.status}</td>
                <td className="py-2 pr-2 text-right">
                  <button onClick={()=>{setEditing(r);setForm({...r});}} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 mr-2">Aç</button>
                  {r.status==="draft" && <button onClick={()=>approve(r)} className="px-2 py-1 bg-blue-600 hover:bg-blue-500 rounded mr-2">Onayla</button>}
                  {r.status==="approved" && <button onClick={()=>adjust(r)} className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 rounded mr-2">Ayarla</button>}
                  <button onClick={()=>del(r)} className="px-2 py-1 bg-rose-600 hover:bg-rose-500 rounded">Sil</button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={4} className="text-center py-6 text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Sağ Form */}
      <div className="w-[45%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">{editing ? "Sayım Düzenle" : "Yeni Sayım"}</div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs text-white/60">Kod</label>
            <input value={form.code} onChange={e=>setForm({...form,code:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-white/60">Tarih</label>
            <input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
        </div>

        <div className="flex justify-between items-center mb-2">
          <div className="font-medium">Kalemler</div>
          <button onClick={addLine} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20">+ Satır</button>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead className="text-white/70"><tr><th className="py-1 pr-1 text-left">SKU</th><th className="py-1 pr-1 text-left">Lokasyon</th><th className="py-1 pr-1 text-left">Sistem</th><th className="py-1 pr-1 text-left">Sayım</th><th className="py-1 pr-1 text-left">Fark</th></tr></thead>
          <tbody>
            {form.lines.map((l,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td><input value={l.sku} onChange={e=>setLine(i,"sku",e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td><input value={l.loc} onChange={e=>setLine(i,"loc",e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td><input type="number" value={l.sysQty} onChange={e=>setLine(i,"sysQty",Number(e.target.value))}
                      className="w-20 text-right bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td><input type="number" value={l.countedQty} onChange={e=>setLine(i,"countedQty",Number(e.target.value))}
                      className="w-20 text-right bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td className={`text-right ${l.diff===0?"text-white/50":l.diff??0>0?"text-emerald-400":"text-rose-400"}`}>{l.diff}</td>
              </tr>
            ))}
            {!form.lines.length && <tr><td colSpan={5} className="text-center text-white/60 py-2">Henüz satır yok</td></tr>}
          </tbody>
        </table>

        <div className="mt-3 flex gap-2">
          <button onClick={save} disabled={busy}
            className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60">
            {busy ? "Kaydediliyor…" : "Kaydet"}
          </button>
        </div>
      </div>
    </div>
  );
}
