"use client";
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type ReqLine = { sku: string; desc: string; qty: number; fromLoc?: string };
type RequestDoc = {
  id?: string;
  code: string;            // örn: REQ-2025-001
  customer?: string;
  date: string;
  status: "draft" | "approved" | "fulfilled" | "cancelled";
  note?: string;
  lines: ReqLine[];
};

const EMPTY: RequestDoc = { code: "", customer: "", date: new Date().toISOString().slice(0,10), status:"draft", lines: [] };

export default function RequestsWindow() {
  const [items, setItems] = useState<RequestDoc[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<RequestDoc>(EMPTY);
  const [editing, setEditing] = useState<RequestDoc|null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "requests"), orderBy("date","desc"));
    const off = onSnapshot(q, (snap)=> setItems(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) }))));
    return () => off();
  }, []);

  const shown = useMemo(()=>{
    const t = filter.trim().toLowerCase();
    if (!t) return items;
    return items.filter(x => x.code.toLowerCase().includes(t) || (x.customer??"").toLowerCase().includes(t) || x.status.toLowerCase().includes(t));
  }, [items, filter]);

  const addLine = () => setForm({ ...form, lines: [...form.lines, { sku:"", desc:"", qty:1 }] });
  const setLine  = (i:number, k:keyof ReqLine, v:any) => {
    const lines=[...form.lines]; (lines[i] as any)[k]=v; setForm({ ...form, lines });
  };
  const delLine  = (i:number) => setForm({ ...form, lines: form.lines.filter((_,idx)=>idx!==i) });

  const save = async () => {
    if (!form.code.trim()) return alert("Kod gerekli");
    try {
      setBusy(true);
      if (form.id) await updateDoc(doc(db,"requests",form.id), form);
      else await addDoc(collection(db,"requests"), form);
      setForm(EMPTY); setEditing(null);
    } finally { setBusy(false); }
  };

  const del = async (row: RequestDoc) => {
    if (!row.id) return;
    if (!confirm(`${row.code} silinsin mi?`)) return;
    await deleteDoc(doc(db,"requests",row.id));
  };

  const approve = async (row: RequestDoc) => {
    if (!row.id) return;
    await updateDoc(doc(db,"requests",row.id), { status:"approved" });
  };

  return (
    <div className="w-full h-full flex">
      {/* Sol: liste */}
      <div className="w-[55%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Ara (kod/müşteri/durum)"
                 className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"/>
          <button onClick={()=>{setForm(EMPTY); setEditing(null);}} className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500">Yeni</button>
        </div>
        <table className="w-full border-collapse">
          <thead className="text-left text-white/70"><tr className="[&>th]:py-2 [&>th]:pr-2">
            <th>Kod</th><th>Müşteri</th><th>Tarih</th><th>Durum</th><th></th></tr></thead>
          <tbody>
            {shown.map(r=>(
              <tr key={r.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{r.code}</td>
                <td className="pr-2">{r.customer}</td>
                <td className="pr-2">{r.date}</td>
                <td className="pr-2">{r.status}</td>
                <td className="pr-2 text-right">
                  <button onClick={()=>{setEditing(r); setForm({...r});}} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 mr-2">Düzenle</button>
                  {r.status==="draft" && (
                    <button onClick={()=>approve(r)} className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 mr-2">Onayla</button>
                  )}
                  <button onClick={()=>del(r)} className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500">✕</button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={5} className="py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Sağ: form */}
      <div className="w-[45%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">{editing ? "Talep Düzenle" : "Yeni Talep"}</div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><label className="text-xs text-white/60">Kod</label>
            <input value={form.code} onChange={e=>setForm({...form, code:e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/></div>
          <div><label className="text-xs text-white/60">Müşteri</label>
            <input value={form.customer ?? ""} onChange={e=>setForm({...form, customer:e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/></div>
          <div><label className="text-xs text-white/60">Tarih</label>
            <input type="date" value={form.date} onChange={e=>setForm({...form, date:e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/></div>
          <div><label className="text-xs text-white/60">Durum</label>
            <select value={form.status} onChange={e=>setForm({...form, status:e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded px-2 py-1">
              <option value="draft">Taslak</option>
              <option value="approved">Onaylandı</option>
              <option value="fulfilled">Tamamlandı</option>
              <option value="cancelled">İptal</option>
            </select></div>
        </div>

        <div className="mb-2 flex justify-between items-center">
          <div className="font-medium">Satırlar</div>
          <button onClick={addLine} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20">+ Satır</button>
        </div>
        <table className="w-full text-xs border-collapse">
          <thead className="text-white/70"><tr className="[&>th]:py-1 text-left">
            <th>SKU</th><th>Açıklama</th><th>Miktar</th><th>Kaynak Lok.</th><th></th></tr></thead>
          <tbody>
            {form.lines.map((l,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td><input value={l.sku} onChange={e=>setLine(i,"sku",e.target.value)}
                           className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td><input value={l.desc} onChange={e=>setLine(i,"desc",e.target.value)}
                           className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td><input type="number" value={l.qty} onChange={e=>setLine(i,"qty",Number(e.target.value))}
                           className="w-20 bg-white/5 border border-white/10 rounded px-1 py-0.5 text-right"/></td>
                <td><input value={l.fromLoc ?? ""} onChange={e=>setLine(i,"fromLoc",e.target.value)}
                           className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5"/></td>
                <td><button onClick={()=>delLine(i)} className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500">✕</button></td>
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
