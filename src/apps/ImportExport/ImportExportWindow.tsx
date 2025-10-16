"use client";
import { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import { collection, getDocs, writeBatch, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { can } from "@/lib/roles";
import { useAppStore } from "@/hooks/useAppStore";

const COLLECTIONS = [
  { key: "products",       label: "Ürünler",            sampleHeaders: ["sku","name","unit","barcodes","supplierCode","active","note"] },
  { key: "suppliers",      label: "Tedarikçiler",       sampleHeaders: ["code","name","taxId","phone","email","address","note","active"] },
  { key: "locations",      label: "Lokasyonlar",        sampleHeaders: ["code","name","type","parentId","capacity","active"] },
  { key: "purchase_orders",label: "Satın Alma Sip.",    sampleHeaders: ["code","supplierName","date","status","note","lines"] },
  { key: "receivings",     label: "Mal Kabul",          sampleHeaders: ["code","poCode","supplierName","date","status","lines"] },
  { key: "putaway_tasks",  label: "Yerleştirme Görev.", sampleHeaders: ["code","receiveCode","sku","desc","qty","from","to","status","date","assignedTo"] },
  { key: "requests",       label: "Depo Talepleri",     sampleHeaders: ["code","customer","date","status","note","lines"] },
  { key: "picking_tasks",  label: "Toplama Görev.",     sampleHeaders: ["code","reqCode","sku","desc","qty","from","status","date","assignedTo"] },
  { key: "shipments",      label: "Sevkiyatlar",        sampleHeaders: ["code","customer","requestCode","date","status","note","lines"] },
  { key: "stock_ledger",   label: "Stok Ledger",        sampleHeaders: ["sku","qty","loc","source","ref","at"] },
];

type Parsed = { data: any[]; errors: any[]; meta: any };

export default function ImportExportWindow() {
  const role = useAppStore(s => s.session.role);
  const [col, setCol] = useState(COLLECTIONS[0].key);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [busy, setBusy] = useState(false);

  const schemaHint = useMemo(() => COLLECTIONS.find(c=>c.key===col)?.sampleHeaders ?? [], [col]);

  if (!can(role ?? undefined, "importexport", "import_export")) {
    return <div className="p-6 text-sm text-white/80">🚫 Yetkin yok (İçe/Dışa aktarım)</div>;
  }

  const onFile = (f: File) => {
    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setParsed(res as any);
      },
    });
  };

  const exportCSV = async () => {
    setBusy(true);
    try {
      const snap = await getDocs(collection(db, col));
      const rows = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));

      // özel alan düzeltmeleri
      const mapRows = rows.map(r => {
        const out: any = { ...r };
        // Dizileri (barcodes, lines vs.) JSON string olarak dışa aktar
        for (const k of Object.keys(out)) {
          const v = out[k];
          if (Array.isArray(v) || (v && typeof v === "object" && !(v.toDate))) out[k] = JSON.stringify(v);
           if (v && v.toDate) out[k] = v.toDate().toISOString();
        }
        return out;
      });

      const csv = Papa.unparse(mapRows);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${col}-${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally { setBusy(false); }
  };

  const importCSV = async () => {
    if (!parsed || !parsed.data?.length) return alert("Önce CSV yükleyin");
    if (!confirm(`${col} için ${parsed.data.length} satır içe aktarılsın mı?`)) return;

    // Özel dönüşümler (JSON string kolonları otomatik parse)
    const normalize = (row: any) => {
      const out: any = {};
      for (const [k, v] of Object.entries(row)) {
        const s = String(v ?? "").trim();
        if (!s) { out[k] = null; continue; }
        // JSON gibi görünen değerleri parse et (ör: lines, barcodes)
        if ((s.startsWith("[") && s.endsWith("]")) || (s.startsWith("{") && s.endsWith("}"))) {
          try { out[k] = JSON.parse(s); continue; } catch {}
        }
        // boolean
        if (s.toLowerCase() === "true")  { out[k] = true;  continue; }
        if (s.toLowerCase() === "false") { out[k] = false; continue; }
        // sayı
        if (!isNaN(Number(s)) && s !== "") { out[k] = Number(s); continue; }
        // tarih (yyyy-mm-dd gibi) — dokunma, string kalsın
        out[k] = s;
      }
      // Koleksiyon bazlı minimal zorunlular
      if (col === "products") {
        out.sku  = out.sku ?? "";
        out.name = out.name ?? "";
        out.barcodes = Array.isArray(out.barcodes) ? out.barcodes : (out.barcodes ? [String(out.barcodes)] : []);
      }
      return out;
    };

    setBusy(true);
    try {
      const data = (parsed.data as any[]).map(normalize);
      // writeBatch ile 400’lük dilimler
      const chunk = 400;
      for (let i = 0; i < data.length; i += chunk) {
        const part = data.slice(i, i + chunk);
        const batch = writeBatch(db);
        for (const row of part) {
          // id alanı sağlanmışsa onunla yaz, yoksa auto-id
          const { id, ...rowData } = row;
          const docRef = id ? doc(db, col, String(id)) : doc(collection(db, col));
          batch.set(docRef, rowData);
        }
        await batch.commit();
      }
      alert("İçe aktarıldı.");
      setParsed(null);
    } catch (e) {
      console.error(e);
      alert("İçe aktarma sırasında hata oluştu.");
    } finally { setBusy(false); }
  };

  return (
    <div className="w-full h-full p-3 text-sm">
      <div className="font-medium text-lg mb-3">İçe / Dışa Aktarım</div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="text-xs text-white/60">Koleksiyon</label>
          <select value={col} onChange={e=>setCol(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded px-2 py-2">
            {COLLECTIONS.map(c => <option key={c.key} value={c.key}>{c.label} ({c.key})</option>)}
          </select>
        </div>
        <div className="flex items-end justify-end gap-2">
          <button onClick={exportCSV} disabled={busy}
                  className="px-3 py-2 rounded bg-white/10 hover:bg-white/20">CSV Dışa Aktar</button>
        </div>
      </div>

      <div className="mb-2">
        <div className="text-xs text-white/60 mb-1">Örnek başlıklar</div>
        <div className="flex flex-wrap gap-2">
          {schemaHint.map(h => <span key={h} className="px-2 py-1 bg-white/10 rounded">{h}</span>)}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 p-3">
        <div className="text-sm font-medium mb-2">CSV İçe Aktar</div>
        <input type="file" accept=".csv,text/csv" onChange={e=>e.target.files?.[0] && onFile(e.target.files[0])}
               className="mb-3" />
        {parsed?.data?.length ? (
          <>
            <div className="text-xs text-white/60 mb-2">Önizleme (ilk 10 satır)</div>
            <div className="max-h-64 overflow-auto border border-white/10 rounded">
              <table className="w-full text-xs">
                <thead className="bg-white/5">
                  <tr>{Object.keys(parsed.data[0]).map((h,i)=><th key={i} className="text-left px-2 py-1">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {parsed.data.slice(0,10).map((r,ri)=>(
                    <tr key={ri} className="border-t border-white/10">
                      {Object.values(r).map((v,vi)=><td key={vi} className="px-2 py-1">{String(v)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3">
              <button onClick={importCSV} disabled={busy}
                      className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60">
                {busy ? "Aktarılıyor…" : "İçe Aktar"}
              </button>
            </div>
          </>
        ) : (
          <div className="text-xs text-white/50">Bir CSV seçin. Başlık satırı zorunlu (header: true).</div>
        )}
      </div>

      <div className="mt-3 text-xs text-white/60">
        * Dizi/obje alanları (örn. <code>barcodes</code>, <code>lines</code>) CSV’de JSON string olarak verilebilir (ör: <code>["ABC","DEF"]</code>).  
        * <code>id</code> kolonu verirseniz aynı id ile yazılır; vermezseniz otomatik oluşturulur.  
        * Büyük dosyalar yazma limitine takılmaması için 400’lük parçalara bölünerek yazılır.
      </div>
    </div>
  );
}
