"use client";
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type Product = {
  id?: string;
  sku: string;            // benzersiz
  name: string;
  unit?: string;          // Adet, Koli, Kg...
  barcodes?: string[];    // çoklu barkod desteği
  supplierCode?: string;  // metin referans (ileride id bağlarız)
  active?: boolean;
  note?: string;
};

const EMPTY: Product = { sku:"", name:"", unit:"Adet", barcodes:[], active:true };

export default function ProductsWindow() {
  const [items, setItems] = useState<Product[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<Product>(EMPTY);
  const [editing, setEditing] = useState<Product|null>(null);
  const [busy, setBusy] = useState(false);
  const [barcodeText, setBarcodeText] = useState("");

  useEffect(() => {
    const q = query(collection(db,"products"), orderBy("sku"));
    const off = onSnapshot(q, snap => setItems(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) }))));
    return () => off();
  }, []);

  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    if (!t) return items;
    return items.filter(p =>
      p.sku.toLowerCase().includes(t) ||
      p.name.toLowerCase().includes(t) ||
      (p.barcodes||[]).some(b => b.toLowerCase().includes(t))
    );
  }, [items, filter]);

  const pushBarcode = () => {
    const code = barcodeText.trim();
    if (!code) return;
    if ((form.barcodes||[]).includes(code)) return;
    setForm({ ...form, barcodes: [...(form.barcodes||[]), code] });
    setBarcodeText("");
  };

  const removeBarcode = (code: string) => {
    setForm({ ...form, barcodes: (form.barcodes||[]).filter(b => b !== code) });
  };

  const save = async () => {
    if (!form.sku.trim() || !form.name.trim()) { alert("SKU ve Ad zorunlu."); return; }
    const exists = items.some(x => x.sku.toLowerCase() === form.sku.trim().toLowerCase() && x.id !== form.id);
    if (exists) { alert("Bu SKU zaten var."); return; }
    try {
      setBusy(true);
      const payload = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        unit: form.unit || null,
        barcodes: (form.barcodes||[]).map(b => b.trim()).filter(Boolean),
        supplierCode: form.supplierCode?.trim() || null,
        note: form.note?.trim() || null,
        active: form.active ?? true,
      };
      if (form.id) await updateDoc(doc(db,"products",form.id), payload);
      else await addDoc(collection(db,"products"), payload);
      setForm(EMPTY); setEditing(null);
    } catch (e) { console.error(e); alert("Kaydetme hatası."); }
    finally { setBusy(false); }
  };

  const edit = (row: Product) => { setEditing(row); setForm({ ...row, barcodes: row.barcodes||[] }); };
  const del  = async (row: Product) => {
    if (!row.id) return;
    if (!confirm(`${row.sku} silinsin mi?`)) return;
    await deleteDoc(doc(db,"products",row.id));
  };

  return (
    <div className="w-full h-full flex">
      {/* Sol: liste */}
      <div className="w-[55%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Ara (SKU/Ad/Barkod)"
                 className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"/>
          <button onClick={()=>{ setForm(EMPTY); setEditing(null); }}
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500">Yeni</button>
        </div>
        <table className="w-full border-collapse">
          <thead className="text-left text-white/70"><tr className="[&>th]:py-2 [&>th]:pr-2">
            <th>SKU</th><th>Ad</th><th>Birim</th><th>Aktif</th><th></th></tr></thead>
          <tbody>
            {shown.map(row=>(
              <tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{row.sku}</td>
                <td className="pr-2">{row.name}</td>
                <td className="pr-2">{row.unit ?? "-"}</td>
                <td className="pr-2">{row.active ? "Evet" : "Hayır"}</td>
                <td className="pr-2 text-right">
                  <button onClick={()=>edit(row)} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 mr-2">Düzenle</button>
                  <button onClick={()=>del(row)}  className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500">✕</button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={5} className="py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Sağ: form */}
      <div className="w-[45%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">{editing ? "Ürün Düzenle" : "Yeni Ürün"}</div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-white/60">SKU *</label>
            <input value={form.sku} onChange={e=>setForm({...form, sku: e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-white/60">Ad *</label>
            <input value={form.name} onChange={e=>setForm({...form, name: e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-white/60">Birim</label>
            <input value={form.unit ?? ""} onChange={e=>setForm({...form, unit: e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-white/60">Tedarikçi Kodu</label>
            <input value={form.supplierCode ?? ""} onChange={e=>setForm({...form, supplierCode: e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>

          <div className="col-span-2">
            <label className="text-xs text-white/60">Barkod Ekle</label>
            <div className="flex gap-2">
              <input value={barcodeText} onChange={e=>setBarcodeText(e.target.value)}
                     className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"/>
              <button onClick={pushBarcode} className="px-3 py-1 rounded bg-white/10 hover:bg-white/20">Ekle</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(form.barcodes||[]).map(b=>(
                <span key={b} className="inline-flex items-center gap-2 bg-white/10 rounded-xl px-2 py-1 text-xs">
                  {b}
                  <button onClick={()=>removeBarcode(b)} className="text-white/60 hover:text-white">✕</button>
                </span>
              ))}
            </div>
          </div>

          <div className="col-span-2">
            <label className="text-xs text-white/60">Not</label>
            <textarea value={form.note ?? ""} onChange={e=>setForm({...form, note: e.target.value})}
                      rows={3} className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>

          <label className="col-span-2 flex items-center gap-2 text-xs text-white/80">
            <input type="checkbox" checked={form.active ?? true} onChange={e=>setForm({...form, active: e.target.checked})}/>
            Aktif
          </label>
        </div>

        <div className="mt-3 flex gap-2">
          <button onClick={save} disabled={busy}
                  className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60">
            {busy ? "Kaydediliyor…" : "Kaydet"}
          </button>
          {editing && (
            <button onClick={()=>{ setForm(EMPTY); setEditing(null); }}
                    className="px-3 py-2 rounded bg-white/10 hover:bg-white/20">Vazgeç</button>
          )}
        </div>
      </div>
    </div>
  );
}
