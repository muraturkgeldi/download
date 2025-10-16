"use client";
import { useEffect, useMemo, useState } from "react";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type POLine = {
  sku: string;
  desc: string;
  qty: number;
  price: number;
};

type PO = {
  id?: string;
  code: string;            // örn: PO-2025-001
  supplierName: string;
  supplierId?: string;
  date: string;
  status: "draft" | "approved" | "closed";
  note?: string;
  lines: POLine[];
  total: number;
};

const EMPTY: PO = {
  code: "",
  supplierName: "",
  date: new Date().toISOString().slice(0,10),
  status: "draft",
  lines: [],
  total: 0,
};

export default function PurchaseOrdersWindow() {
  const [items, setItems] = useState<PO[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<PO>(EMPTY);
  const [editing, setEditing] = useState<PO|null>(null);
  const [busy, setBusy] = useState(false);

  // Canlı liste
  useEffect(() => {
    const q = query(collection(db, "purchase_orders"), orderBy("date", "desc"));
    const off = onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    });
    return () => off();
  }, []);

  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    if (!t) return items;
    return items.filter(x =>
      x.code.toLowerCase().includes(t) ||
      x.supplierName.toLowerCase().includes(t) ||
      (x.status ?? "").toLowerCase().includes(t)
    );
  }, [items, filter]);

  const calcTotal = (lines: POLine[]) =>
    lines.reduce((s, l) => s + (Number(l.qty) * Number(l.price)), 0);

  const save = async () => {
    if (!form.code.trim() || !form.supplierName.trim()) {
      alert("Kod ve tedarikçi adı zorunlu.");
      return;
    }
    try {
      setBusy(true);
      const payload = { ...form, total: calcTotal(form.lines) };
      if (form.id) {
        await updateDoc(doc(db, "purchase_orders", form.id), payload);
      } else {
        await addDoc(collection(db, "purchase_orders"), payload);
      }
      setForm(EMPTY); setEditing(null);
    } catch (e) {
      console.error(e);
      alert("Kaydetme hatası.");
    } finally { setBusy(false); }
  };

  const del = async (row: PO) => {
    if (!row.id) return;
    if (!confirm(`${row.code} silinsin mi?`)) return;
    await deleteDoc(doc(db, "purchase_orders", row.id));
  };

  const edit = (row: PO) => { setEditing(row); setForm({ ...row }); };
  const cancel = () => { setForm(EMPTY); setEditing(null); };

  // Satır işlemleri
  const addLine = () => setForm({
    ...form,
    lines: [...form.lines, { sku: "", desc: "", qty: 1, price: 0 }],
  });

  const updateLine = (i: number, key: keyof POLine, val: any) => {
    const updated = [...form.lines];
    (updated[i] as any)[key] = val;
    setForm({ ...form, lines: updated });
  };

  const removeLine = (i: number) => {
    const updated = form.lines.filter((_, idx) => idx !== i);
    setForm({ ...form, lines: updated });
  };

  return (
    <div className="w-full h-full flex">
      {/* Sol: Liste */}
      <div className="w-[55%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input
            value={filter}
            onChange={e=>setFilter(e.target.value)}
            placeholder="Ara (kod / tedarikçi / durum)"
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"
          />
          <button
            onClick={() => { setForm(EMPTY); setEditing(null); }}
            className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500"
          >Yeni</button>
        </div>

        <table className="w-full border-collapse">
          <thead className="text-left text-white/70">
            <tr className="[&>th]:py-2 [&>th]:pr-2">
              <th>Kod</th><th>Tedarikçi</th><th>Tarih</th><th>Durum</th><th>Toplam</th><th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map(row => (
              <tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{row.code}</td>
                <td className="pr-2">{row.supplierName}</td>
                <td className="pr-2">{row.date}</td>
                <td className="pr-2">{row.status}</td>
                <td className="pr-2">{row.total.toFixed(2)}</td>
                <td className="pr-2 text-right">
                  <button onClick={()=>edit(row)} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 mr-2">Düzenle</button>
                  <button onClick={()=>del(row)} className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500">Sil</button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr><td colSpan={6} className="py-6 text-center text-white/60">Kayıt yok</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Sağ: Form */}
      <div className="w-[45%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">{editing ? "Sipariş Düzenle" : "Yeni Sipariş"}</div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs text-white/60">Kod</label>
            <input value={form.code} onChange={e=>setForm({...form, code:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>
          <div>
            <label className="text-xs text-white/60">Tedarikçi</label>
            <input value={form.supplierName} onChange={e=>setForm({...form, supplierName:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>
          <div>
            <label className="text-xs text-white/60">Tarih</label>
            <input type="date" value={form.date} onChange={e=>setForm({...form, date:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>
          <div>
            <label className="text-xs text-white/60">Durum</label>
            <select value={form.status} onChange={e=>setForm({...form, status:e.target.value as any})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1">
              <option value="draft">Taslak</option>
              <option value="approved">Onaylandı</option>
              <option value="closed">Kapatıldı</option>
            </select>
          </div>
        </div>

        {/* Satır Tablosu */}
        <div className="mb-2 flex justify-between items-center">
          <div className="font-medium">Satırlar</div>
          <button onClick={addLine} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20">+ Satır</button>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead className="text-white/70">
            <tr className="[&>th]:py-1 [&>th]:pr-1 text-left">
              <th>Ürün</th><th>Açıklama</th><th>Miktar</th><th>B.Fiyat</th><th></th>
            </tr>
          </thead>
          <tbody>
            {form.lines.map((l, i) => (
              <tr key={i} className="border-t border-white/10">
                <td><input value={l.sku} onChange={e=>updateLine(i,"sku",e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5" /></td>
                <td><input value={l.desc} onChange={e=>updateLine(i,"desc",e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded px-1 py-0.5" /></td>
                <td><input type="number" value={l.qty} onChange={e=>updateLine(i,"qty",Number(e.target.value))}
                  className="w-16 bg-white/5 border border-white/10 rounded px-1 py-0.5 text-right" /></td>
                <td><input type="number" value={l.price} onChange={e=>updateLine(i,"price",Number(e.target.value))}
                  className="w-20 bg-white/5 border border-white/10 rounded px-1 py-0.5 text-right" /></td>
                <td><button onClick={()=>removeLine(i)} className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500">✕</button></td>
              </tr>
            ))}
            {!form.lines.length && (
              <tr><td colSpan={5} className="text-center text-white/60 py-2">Henüz satır yok</td></tr>
            )}
          </tbody>
        </table>

        <div className="mt-2 text-right text-white/80">
          <span className="text-xs">Toplam: </span>
          <span className="font-bold">{calcTotal(form.lines).toFixed(2)}</span>
        </div>

        <div className="mt-3 flex gap-2">
          <button onClick={save} disabled={busy}
            className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60">
            {busy ? "Kaydediliyor…" : "Kaydet"}
          </button>
          {editing && (
            <button onClick={cancel} className="px-3 py-2 rounded bg-white/10 hover:bg-white/20">Vazgeç</button>
          )}
        </div>
      </div>
    </div>
  );
}
