"use client";
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Tour from "@/components/Tour";
import HelpMenu from "@/components/HelpMenu";
import { getArgoxProfile } from "@/lib/printProfile";
import { loadDefaultTemplate } from "@/lib/labels/loadTemplate";
import { renderTemplate } from "@/lib/labels/render";
import { validateData } from "@/lib/labels/validateVars";
import { mergeWithDefaults } from "@/lib/labels/defaults";


type ShipLine = {
  sku: string;
  desc?: string;
  qty: number;
  from?: string;   // kaynak lokasyon bilgisi referans için
  pickCode?: string;
};

type Shipment = {
  id?: string;
  code: string;               // SHP-2025-001
  customer?: string;          // request.customer
  requestCode?: string;       // REQ-...
  date: string;
  status: "draft" | "manifested" | "shipped" | "cancelled";
  lines: ShipLine[];
  note?: string;
  mode: "INTERNAL" | "CONTAINER" | "COURIER";
  agreement?: "PARCEL" | "FCL";
  consignee: { name: string; phone?: string; addr?: string };
  invoiceNo?: string;
  parcelCount: number;
  carrierName?: string;
  containerNo?: string;
  sealNo?: string;
};

const EMPTY: Shipment = {
  code: "",
  date: new Date().toISOString().slice(0,10),
  status: "draft",
  lines: [],
  mode: "INTERNAL",
  consignee: { name: ""},
  parcelCount: 1,
};

function ReprintButton({ hdr, pkg }: { hdr: any; pkg: any }) {
    async function reprint() {
        const prof = await getArgoxProfile();
        const lang = (localStorage.getItem("argox_lang") as any) || prof.lang;
        
        const { buildLabel } = await import('@/lib/labels/carriers');
        const raw = buildLabel({ argox: { ...prof, lang } }, hdr, pkg, { gtin: pkg.gtin, lot: pkg.lot, serial: pkg.serial });

        await fetch("/api/print/queue", { method: "POST", body: JSON.stringify({ lang, payload: raw, profile: { ...prof, lang } }) });
        alert("Yeniden yazdırma isteği kuyruğa eklendi ✓");
    }

    return (
        <button onClick={reprint} className="px-2 py-1 rounded bg-white/10 text-xs">Yeniden Yazdır</button>
    );
}


export default function ShipmentsWindow() {
  const [items, setItems] = useState<Shipment[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<Shipment>(EMPTY);
  const [editing, setEditing] = useState<Shipment|null>(null);
  const [busy, setBusy] = useState(false);
  const [argoxLang,setArgoxLang]=useState<"PPLB"|"PPLA"|"TSPL">("PPLB");
  const [courierBold,setCourierBold]=useState<boolean>(()=> (typeof window !== "undefined" && localStorage.getItem("courier_bold")==="1"));

  useEffect(()=>{ if (typeof window !== "undefined") setArgoxLang((localStorage.getItem("argox_lang") as any) || "PPLB"); }, []);
  useEffect(()=>{ if (typeof window !== "undefined") localStorage.setItem("argox_lang",argoxLang); },[argoxLang]);
  useEffect(()=>{ if (typeof window !== "undefined") localStorage.setItem("courier_bold", courierBold?"1":"0"); },[courierBold]);


  const [approvedReqs, setApprovedReqs] = useState<any[]>([]);
  const [donePicks, setDonePicks] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db,"shipments"), orderBy("date","desc"));
    const off = onSnapshot(q, (snap)=> setItems(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) }))));
    return () => off();
  }, []);

  useEffect(() => {
    getDocs(query(collection(db,"requests"), where("status","==","approved"))).then(snap=>{
      setApprovedReqs(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    });
    getDocs(query(collection(db,"picking_tasks"), where("status","==","done"))).then(snap=>{
      setDonePicks(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    });
  }, []);

  const shown = useMemo(()=>{
    const t = filter.trim().toLowerCase();
    if (!t) return items;
    return items.filter(x =>
      (x.code||"").toLowerCase().includes(t) ||
      (x.customer||"").toLowerCase().includes(t) ||
      (x.status||"").toLowerCase().includes(t)
    );
  }, [items, filter]);

  const bindRequest = (reqId: string) => {
    const r = approvedReqs.find(x=>x.id===reqId);
    if (!r) return;
    setForm({ ...form, customer: r.customer, requestCode: r.code });
  };

  const addFromPick = (pickId: string) => {
    const p = donePicks.find(x=>x.id===pickId);
    if (!p) return;
    setForm({
      ...form,
      lines: [
        ...form.lines,
        { sku: p.sku, desc: p.desc, qty: Number(p.qty)||0, from: p.from, pickCode: p.code },
      ],
    });
  };

  const save = async () => {
    if (!form.code.trim()) return alert("Kod gerekli");
    if (!form.lines.length) return alert("En az bir satır ekleyin");
    setBusy(true);
    try {
      if (form.id) await updateDoc(doc(db,"shipments",form.id), form);
      else await addDoc(collection(db,"shipments"), form);
      setForm(EMPTY); setEditing(null);
    } finally { setBusy(false); }
  };

  const setStatus = async (status: Shipment["status"]) => {
    if (!form.id) return alert("Önce kaydedin");
    await updateDoc(doc(db,"shipments",form.id), { status });
    setForm({ ...form, status });
  };
  
  async function printCourierFromTemplate(hdr:any, piece:{pieceIndex:number; totalPieces:number}){
    const tpl = await loadDefaultTemplate("courier_big");
    if (!tpl) throw new Error("Şablon yok (courier_big)");
    
    const basePayload = {
      consignee: hdr.consignee?.name,
      pieceIndex: piece.pieceIndex,
      totalPieces: piece.totalPieces,
      phone: hdr.consignee?.phone,
      note: hdr.note,
      now: Date.now()
    };
    
    const payload = await mergeWithDefaults("courier_big", basePayload);

    const must = validateData(tpl.required || ["consignee", "pieceIndex", "totalPieces"], payload);
    if (!must.ok) {
        throw new Error("Eksik alan(lar): " + must.missing.join(", "));
    }

    const prof = await getArgoxProfile();
    const lang = (localStorage.getItem("argox_lang") as any) || tpl.lang || prof.lang;
    const courierBold = localStorage.getItem("courier_bold")==="1";
    const raw = renderTemplate(tpl.body, {...payload, bold: courierBold});

    await fetch("/api/print/queue", {
      method:"POST",
      body: JSON.stringify({ lang, payload: raw, profile: { ...prof, lang } })
    });
  }

  async function printCourierLabels(hdr:any){
    try {
      for (let i=1;i<=hdr.parcelCount;i++){
        await printCourierFromTemplate(hdr, { pieceIndex: i, totalPieces: hdr.parcelCount });
      }
      alert("Etiketler yazıcıya gönderildi.");
    } catch (e: any) {
      alert("Etiket hatası: " + e.message);
    }
  }


  return (
    <div className="w-full h-full flex">
        <Tour id="ship_v1" steps={[
            { selector:"#ship-header", title:"Ayarlar", text:"Oto-yazdır / Canlı yenile / Taşıyıcı seçimi." },
            { selector:"#ship-pack",   title:"Paketleme", text:"Seçili satırları paketle." },
            { selector:"#ship-print",  title:"Etiket", text:"Argox yazıcıya barkod etiketi gönder." }
        ]}/>
        <HelpMenu tourIds={["ship_v1"]}/>

      <div className="w-[55%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2" id="ship-header">
          <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Ara (kod/müşteri/durum)"
                 className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"/>
          <button onClick={()=>{ setForm(EMPTY); setEditing(null); }}
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500">Yeni</button>
        </div>

        <table className="w-full border-collapse">
          <thead className="text-left text-white/70"><tr className="[&>th]:py-2 [&>th]:pr-2">
            <th>Kod</th><th>Müşteri</th><th>Tarih</th><th>Durum</th><th></th></tr></thead>
          <tbody>
          {shown.map(r=>(
            <tr key={r.id} className="border-t border-white/10 hover:bg-white/5">
              <td className="py-2 pr-2">{r.code}</td>
              <td className="pr-2">{r.customer ?? "-"}</td>
              <td className="pr-2">{r.date}</td>
              <td className="pr-2">{r.status}</td>
              <td className="pr-2 text-right">
                <button onClick={()=>{ setEditing(r); setForm({...r}); }}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20">Aç</button>
              </td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={5} className="py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="w-[45%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">{editing ? "Sevkiyat Düzenle" : "Yeni Sevkiyat"}</div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div><label className="text-xs text-white/60">Kod</label>
            <input value={form.code} onChange={e=>setForm({...form, code:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/></div>
          <div><label className="text-xs text-white/60">Tarih</label>
            <input type="date" value={form.date} onChange={e=>setForm({...form, date:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/></div>

          <div className="col-span-2">
            <label className="text-xs text-white/60">Talep (opsiyonel)</label>
            <select onChange={e=>bindRequest(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded px-2 py-1">
              <option value="">— Seçiniz —</option>
              {approvedReqs.map(r=>(
                <option key={r.id} value={r.id}>{r.code} — {r.customer}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-white/60">Müşteri</label>
            <input value={form.customer ?? ""} onChange={e=>setForm({...form, customer:e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-white/60">Talep Kodu</label>
            <input value={form.requestCode ?? ""} readOnly
              className="w-full bg-white/10 border border-white/10 rounded px-2 py-1 text-white/60"/>
          </div>
          <div>
            <label className="text-xs text-white/60">Taşıma Modu</label>
            <select value={form.mode} onChange={e=>setForm({...form, mode: e.target.value as any})} className="w-full px-2 py-1 rounded bg-white/10 text-xs">
              <option value="INTERNAL">Kendi Taşıma</option>
              <option value="CONTAINER">Konteyner/Parsiyel</option>
              <option value="COURIER">Kargo Şirketi</option>
            </select>
          </div>
           {form.mode!=="INTERNAL" && (
            <div>
              <label className="text-xs text-white/60">Parça Sayısı</label>
              <input type="number" min={1} value={form.parcelCount} onChange={e=>setForm({...form, parcelCount: Number(e.target.value)||1})}
                    className="w-full px-2 py-1 rounded bg-white/10 text-xs" placeholder="Parça sayısı" />
            </div>
           )}
           {form.mode==="COURIER" && (
            <div className="col-span-2 grid grid-cols-3 gap-2">
                <input value={form.consignee.phone} onChange={e=>setForm({...form, consignee: {...form.consignee, phone: e.target.value}})}
                    placeholder="Telefon" className="px-2 py-1 rounded bg-white/10 text-xs"/>
                <input value={form.note} onChange={e=>setForm({...form, note: e.target.value})}
                    placeholder="Ek Not (örn. “Güvenliğe bırakma”)" className="px-2 py-1 rounded bg-white/10 text-xs col-span-2"/>
            </div>
            )}
           {form.mode==="CONTAINER" && (
            <>
              <select value={form.agreement} onChange={e=>setForm({...form, agreement: e.target.value as any})} className="w-full px-2 py-1 rounded bg-white/10 text-xs">
                <option value="PARCEL">Parsiyel</option>
                <option value="FCL">Komple Konteyner</option>
              </select>
              <div className="grid grid-cols-2 gap-2 col-span-2">
                <input value={form.containerNo} onChange={e=>setForm({...form, containerNo: e.target.value})} placeholder="Container No" className="px-2 py-1 rounded bg-white/10 text-xs"/>
                <input value={form.sealNo} onChange={e=>setForm({...form, sealNo: e.target.value})} placeholder="Seal No" className="px-2 py-1 rounded bg-white/10 text-xs"/>
              </div>
            </>
           )}
        </div>

        <div className="mb-2 flex items-center justify-between">
          <div className="font-medium">Satırlar</div>
          <div className="flex gap-2">
            <select onChange={e=>addFromPick(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded px-2 py-1">
              <option value="">— Done Picking’ten ekle —</option>
              {donePicks.map(p=>(
                <option key={p.id} value={p.id}>{p.code} — {p.sku} / {p.qty}</option>
              ))}
            </select>
          </div>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead className="text-white/70"><tr className="[&>th]:py-1 text-left">
            <th>SKU</th><th>Açıklama</th><th>Adet</th><th>Kaynak</th><th>Pick</th><th></th></tr></thead>
          <tbody>
          {form.lines.map((l: any, i)=>(
            <tr key={i} className="border-t border-white/10">
              <td>{l.sku}</td>
              <td>{l.desc ?? "-"}</td>
              <td>{l.qty}</td>
              <td>{l.from ?? "-"}</td>
              <td>{l.pickCode ?? "-"}</td>
              <td><ReprintButton hdr={form} pkg={l} /></td>
            </tr>
          ))}
          {!form.lines.length && <tr><td colSpan={6} className="text-center text-white/60 py-2">Henüz satır yok</td></tr>}
          </tbody>
        </table>

        <div className="mt-3 flex gap-2">
          <button id="ship-pack" onClick={save} disabled={busy}
                  className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60">
            {busy ? "Kaydediliyor…" : "Kaydet"}
          </button>
          {form.id && (
            <>
              <button onClick={()=>setStatus("manifested")}
                      className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-500">Manifest</button>
              <button id="ship-print" onClick={()=>setStatus("shipped")}
                      className="px-3 py-2 rounded bg-indigo-600 hover:bg-indigo-500">Sevk Et</button>
            </>
          )}
        </div>

        <div className="text-xs text-white/60 mt-2">
          Not: Stok düşüm işlemi picking “done” anında ledger’a işlendiği için, sevkiyat belgesi sadece izlenebilirlik içindir.
          İleride E-irsaliye / PDF çıktı / etiket gibi aksiyonlar buradan tetiklenecek.
        </div>
        
        {form.id && (
          <div className="mt-3 rounded-xl border border-white/10 p-3 text-xs">
            <div className="font-medium mb-1">Yazıcı Çıktısı</div>
            <div className="flex items-center gap-4">
                <select value={argoxLang} onChange={e=>setArgoxLang(e.target.value as any)} className="px-2 py-1 rounded bg-white/10 text-xs">
                    <option>PPLB</option><option>PPLA</option><option>TSPL</option>
                </select>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={courierBold} onChange={e=>setCourierBold(e.target.checked)} />
                  Courier Etiket: Kalın Yazı
                </label>
                <button
                    onClick={()=>printCourierLabels(form)}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20"
                >Yazdır</button>
            </div>
            <div className="text-white/50 mt-2">
              Seçili dil ve moda göre etiket basar.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
