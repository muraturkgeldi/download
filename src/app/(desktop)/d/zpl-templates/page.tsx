"use client";
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState } from "react";

export default function ZPLEditor(){
  const [rows,setRows]=useState<any[]>([]);
  const [body,setBody]=useState<string>("^XA\n^CF0,30\n^FO40,40^FDHello {ID}!^FS\n^XZ");
  const [name,setName]=useState("Default"); const [type,setType]=useState("package");
  const [preview,setPreview]=useState<string>("");

  useEffect(()=> onSnapshot(collection(db,"zpl_templates"), s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);

  async function save(){
    const ref = await addDoc(collection(db,"zpl_templates"), { name, type, body, updatedAt: serverTimestamp() });
    alert(`Kaydedildi: ${ref.id}`);
  }
  async function update(r:any){
    await setDoc(doc(db,"zpl_templates", r.id), { ...r, updatedAt: serverTimestamp() }, { merge:true });
    alert("Güncellendi");
  }
  async function remove(id:string){ await deleteDoc(doc(db,"zpl_templates", id)); }

  function renderPreview(ctx:any){
    // çok basit placeholder motoru: {KEY}
    let out = body;
    Object.keys(ctx||{}).forEach(k=>{
      out = out.replaceAll(`{${k}}`, String(ctx[k]));
    });
    setPreview(out);
  }

  const ctxDefault = useMemo(()=>({ ID:"PKG-123", SKU:"FG-100", QTY:10, FROM:"STAGE", TO:"A01-01" }),[]);
  useEffect(()=>{ renderPreview(ctxDefault); },[body, ctxDefault]);

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">ZPL Şablonları</div>

      <div className="grid grid-cols-4 gap-2">
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Şablon adı" className="px-3 py-2 rounded bg-white/10"/>
        <select value={type} onChange={e=>setType(e.target.value)} className="px-3 py-2 rounded bg-white/10">
          <option value="package">package</option><option value="shipment">shipment</option><option value="custom">custom</option>
        </select>
        <button onClick={save} className="px-3 py-2 rounded bg-emerald-600">Yeni Kaydet</button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <textarea value={body} onChange={e=>setBody(e.target.value)} rows={18}
          className="w-full px-3 py-2 rounded bg-white/10 font-mono" />
        <div className="rounded-2xl border border-white/10 p-2">
          <div className="text-xs opacity-80">Önizleme (ZPL metni)</div>
          <pre className="text-xs whitespace-pre-wrap">{preview}</pre>
          <div className="text-[10px] opacity-60 mt-2">Placeholders: {"{ID}"}, {"{SKU}"}, {"{QTY}"}, {"{FROM}"}, {"{TO}"} …</div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Ad</th><th>Tür</th><th>Güncel</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.name}</td>
                <td className="text-center">{r.type}</td>
                <td className="text-center">{r.updatedAt?.toDate?.().toLocaleString?.() || "—"}</td>
                <td className="px-2 py-1 text-right">
                  <button onClick={()=>{ setName(r.name); setType(r.type); setBody(r.body); }} className="px-2 py-1 rounded bg-white/10">Düzenle</button>
                  <button onClick={()=>remove(r.id)} className="ml-2 px-2 py-1 rounded bg-rose-700">Sil</button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-3 py-6 text-center text-white/60">Şablon yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
