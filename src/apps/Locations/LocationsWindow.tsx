"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc, where
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type Location = {
  id?: string;
  code: string;      // örn: WH-01, A-01-01
  name: string;      // görünen ad
  type: "WH"|"ZONE"|"BIN";
  parentId?: string; // hiyerarşi için (WH -> ZONE -> BIN)
  capacity?: number; // opsiyon
  active?: boolean;
};

const EMPTY: Location = { code: "", name: "", type: "BIN", active: true };

export default function LocationsWindow() {
  const [items, setItems] = useState<Location[]>([]);
  const [filter, setFilter] = useState<string>("");
  const [editing, setEditing] = useState<Location | null>(null);
  const [form, setForm] = useState<Location>(EMPTY);
  const [busy, setBusy] = useState(false);

  // Canlı liste
  useEffect(() => {
    const q = query(collection(db, "locations"), orderBy("code"));
    const off = onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    });
    return () => off();
  }, []);

  const parentOptions = useMemo(
    () => items.filter(x => x.type !== "BIN"),
    [items]
  );

  const shown = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return items;
    return items.filter(x =>
      x.code.toLowerCase().includes(term) ||
      x.name.toLowerCase().includes(term) ||
      (x.type||"").toLowerCase().includes(term)
    );
  }, [items, filter]);

  const save = async () => {
    if (!form.code.trim() || !form.name.trim()) return alert("Kod ve ad gerekli");
    try {
      setBusy(true);
      // benzersiz kod kontrolü (basit)
      const exists = items.some(x => x.code.toLowerCase() === form.code.trim().toLowerCase() && x.id !== form.id);
      if (exists) { alert("Bu kod zaten var."); return; }

      if (form.id) {
        await updateDoc(doc(db, "locations", form.id), {
          code: form.code.trim(),
          name: form.name.trim(),
          type: form.type,
          parentId: form.parentId || null,
          capacity: Number(form.capacity) || null,
          active: form.active ?? true,
        });
      } else {
        await addDoc(collection(db, "locations"), {
          code: form.code.trim(),
          name: form.name.trim(),
          type: form.type,
          parentId: form.parentId || null,
          capacity: Number(form.capacity) || null,
          active: true,
        });
      }
      setForm(EMPTY); setEditing(null);
    } catch (e) {
      console.error(e);
      alert("Kaydetme hatası.");
    } finally { setBusy(false); }
  };

  const edit = (row: Location) => {
    setEditing(row);
    setForm({ ...row });
  };

  const del = async (row: Location) => {
    if (!row.id) return;
    // alt bağımlılık kontrolü (örnek: alt BIN/ZONE var mı)
    const qq = query(collection(db, "locations"), where("parentId", "==", row.id));
    // Basit kontrol — detaylı engellemeyi kural ve fonksiyonlarla genişletiriz
    // (performans için burada sadece kullanıcı uyarıyoruz)
    if (!confirm(`Silinsin mi? ${row.code}`)) return;
    await deleteDoc(doc(db, "locations", row.id));
  };

  const cancel = () => { setForm(EMPTY); setEditing(null); };

  return (
    <div className="w-full h-full flex">
      {/* Sol: Liste */}
      <div className="w-[52%] h-full border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input
            value={filter} onChange={e=>setFilter(e.target.value)}
            placeholder="Ara (kod/ad/tip)"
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
              <th>Kod</th><th>Ad</th><th>Tip</th><th>Üst</th><th>Durum</th><th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map(row => (
              <tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{row.code}</td>
                <td className="pr-2">{row.name}</td>
                <td className="pr-2">{row.type}</td>
                <td className="pr-2">{parentOptions.find(p=>p.id===row.parentId)?.code ?? "-"}</td>
                <td className="pr-2">{row.active ? "Aktif" : "Pasif"}</td>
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
      <div className="w-[48%] h-full p-3 text-sm">
        <div className="font-medium mb-2">{editing ? "Lokasyon Düzenle" : "Yeni Lokasyon"}</div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-1">
            <label className="text-xs text-white/60">Kod</label>
            <input value={form.code} onChange={e=>setForm({...form, code:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>
          <div className="col-span-1">
            <label className="text-xs text-white/60">Ad</label>
            <input value={form.name} onChange={e=>setForm({...form, name:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div className="col-span-1">
            <label className="text-xs text-white/60">Tip</label>
            <select value={form.type} onChange={e=>setForm({...form, type: e.target.value as any})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1">
              <option value="WH">Depo (WH)</option>
              <option value="ZONE">Bölge (ZONE)</option>
              <option value="BIN">Raf / Göz (BIN)</option>
            </select>
          </div>

          <div className="col-span-1">
            <label className="text-xs text-white/60">Üst Lokasyon</label>
            <select value={form.parentId ?? ""} onChange={e=>setForm({...form, parentId: e.target.value || undefined})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1">
              <option value="">—</option>
              {parentOptions.map(p => (
                <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
              ))}
            </select>
          </div>

          <div className="col-span-1">
            <label className="text-xs text-white/60">Kapasite (opsiyon)</label>
            <input value={form.capacity ?? ""} onChange={e=>setForm({...form, capacity: Number(e.target.value||0)})}
              inputMode="numeric" className="w-full bg-white/5 border border-white/10 rounded px-2 py-1" />
          </div>

          <div className="col-span-1 flex items-end">
            <label className="flex items-center gap-2 text-xs text-white/80">
              <input type="checkbox" checked={form.active ?? true}
                     onChange={e=>setForm({...form, active: e.target.checked})} />
              Aktif
            </label>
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
