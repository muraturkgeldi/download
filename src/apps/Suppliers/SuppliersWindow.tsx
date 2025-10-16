"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query,
  updateDoc
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type Supplier = {
  id?: string;
  code: string;         // benzersiz: TED-001
  name: string;         // firma adı
  taxId?: string;       // vergi no
  phone?: string;
  email?: string;
  address?: string;
  note?: string;
  active?: boolean;
};

const EMPTY: Supplier = { code: "", name: "", active: true };

export default function SuppliersWindow() {
  const [items, setItems] = useState<Supplier[]>([]);
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<Supplier>(EMPTY);
  const [busy, setBusy] = useState(false);

  // Canlı liste
  useEffect(() => {
    const q = query(collection(db, "suppliers"), orderBy("code"));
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
      x.name.toLowerCase().includes(t) ||
      (x.taxId ?? "").toLowerCase().includes(t) ||
      (x.phone ?? "").toLowerCase().includes(t) ||
      (x.email ?? "").toLowerCase().includes(t)
    );
  }, [items, filter]);

  const save = async () => {
    if (!form.code.trim() || !form.name.trim()) { alert("Kod ve Ad zorunlu."); return; }
    // benzersiz kod kontrolü
    const exists = items.some(x => x.code.toLowerCase() === form.code.trim().toLowerCase() && x.id !== form.id);
    if (exists) { alert("Bu tedarikçi kodu zaten var."); return; }

    try {
      setBusy(true);
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        taxId: form.taxId?.trim() || null,
        phone: form.phone?.trim() || null,
        email: form.email?.trim() || null,
        address: form.address?.trim() || null,
        note: form.note?.trim() || null,
        active: form.active ?? true,
      };
      if (form.id) {
        await updateDoc(doc(db, "suppliers", form.id), payload);
      } else {
        await addDoc(collection(db, "suppliers"), payload);
      }
      setForm(EMPTY); setEditing(null);
    } catch (e) {
      console.error(e);
      alert("Kaydetme hatası.");
    } finally { setBusy(false); }
  };

  const edit = (row: Supplier) => { setEditing(row); setForm({ ...row }); };

  const del = async (row: Supplier) => {
    if (!row.id) return;
    if (!confirm(`Silinsin mi? ${row.code} — ${row.name}`)) return;
    // Not: İleride PO/Invoice referans kontrolü eklenecek (foreign key soft-check).
    await deleteDoc(doc(db, "suppliers", row.id));
  };

  const cancel = () => { setForm(EMPTY); setEditing(null); };

  return (
    <div className="w-full h-full flex">
      {/* Sol: Liste */}
      <div className="w-[56%] h-full border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input
            value={filter} onChange={e=>setFilter(e.target.value)}
            placeholder="Ara (kod/ad/vergi no/mail/telefon)"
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
              <th>Kod</th><th>Ad</th><th>Vergi No</th><th>Telefon</th><th>E-posta</th><th>Durum</th><th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map(row => (
              <tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{row.code}</td>
                <td className="pr-2">{row.name}</td>
                <td className="pr-2">{row.taxId ?? "-"}</td>
                <td className="pr-2">{row.phone ?? "-"}</td>
                <td className="pr-2">{row.email ?? "-"}</td>
                <td className="pr-2">{row.active ? "Aktif" : "Pasif"}</td>
                <td className="pr-2 text-right">
                  <button onClick={()=>edit(row)} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 mr-2">Düzenle</button>
                  <button onClick={()=>del(row)} className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500">Sil</button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr><td colSpan={7} className="py-6 text-center text-white/60">Kayıt yok</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Sağ: Form */}
      <div className="w-[44%] h-full p-3 text-sm">
        <div className="font-medium mb-2">{editing ? "Tedarikçi Düzenle" : "Yeni Tedarikçi"}</div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-white/60">Kod *</label>
            <input value={form.code} onChange={e=>setForm({...form, code:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>
          <div>
            <label className="text-xs text-white/60">Ad *</label>
            <input value={form.name} onChange={e=>setForm({...form, name:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div>
            <label className="text-xs text-white/60">Vergi No</label>
            <input value={form.taxId ?? ""} onChange={e=>setForm({...form, taxId:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>
          <div>
            <label className="text-xs text-white/60">Telefon</label>
            <input value={form.phone ?? ""} onChange={e=>setForm({...form, phone:e.target.value})}
              inputMode="tel" className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div className="col-span-2">
            <label className="text-xs text-white/60">E-posta</label>
            <input value={form.email ?? ""} onChange={e=>setForm({...form, email:e.target.value})}
              type="email" className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div className="col-span-2">
            <label className="text-xs text-white/60">Adres</label>
            <textarea value={form.address ?? ""} onChange={e=>setForm({...form, address:e.target.value})}
              rows={3} className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div className="col-span-2">
            <label className="text-xs text-white/60">Not</label>
            <textarea value={form.note ?? ""} onChange={e=>setForm({...form, note:e.target.value})}
              rows={3} className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" checked={form.active ?? true}
              onChange={e=>setForm({...form, active: e.target.checked})} />
            <span className="text-xs text-white/80">Aktif</span>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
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
