"use client";

import { useEffect, useMemo, useState, use } from "react";
import { db } from "@/lib/firebase/config";
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { getBalanceOnce, postMovement } from "@/lib/stock";
import { useRouter } from "next/navigation";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";

type Line = { sku:string; loc?:string; counted:number; expected?:number; diff?:number };

// helper: barkod -> sku
async function skuFromBarcode(code: string): Promise<string | null> {
  // products.barcode dizilerinde arar
  const snap = await getDocs(query(collection(db, "products"), where("barcodes", "array-contains", code)));
  if (!snap.empty) {
    const p = snap.docs[0].data() as any;
    return p.sku as string;
  }
  return null;
}


export default function MobileCountDetail({ params }:{ params:{ id:string }}) {
  const { id } = use(params);
  const router = useRouter();
  const [sheet, setSheet] = useState<any>(null);
  const [sku, setSku] = useState("");
  const [loc, setLoc] = useState("");
  const [qty, setQty] = useState("");
  const [camId, setCamId] = useState<string | null>(null);

  // yükle
  useEffect(() => {
    (async () => {
      const s = await getDoc(doc(db,"cycle_counts", id));
      setSheet({ id:s.id, ...(s.data() as any) });
    })();
  }, [id]);

  const lines: Line[] = useMemo(() => sheet?.lines ?? [], [sheet]);

  const addOrUpdate = async () => {
    if (!sku.trim()) return alert("SKU gir");
    const n = Number(qty||1);
    const arr = [...lines];
    const idx = arr.findIndex(l => l.sku===sku.trim() && (l.loc||"") === (loc||""));
    if (idx >= 0) arr[idx].counted = n; else arr.push({ sku: sku.trim(), loc: loc || undefined, counted:n });
    await updateDoc(doc(db,"cycle_counts", id), { lines: arr });
    setSheet({ ...sheet, lines: arr });
    setQty(""); if (navigator.vibrate) navigator.vibrate(15);
  };

  const fetchExpected = async (i:number) => {
    const row = lines[i];
    const expected = await getBalanceOnce(row.sku, row.loc);
    const arr = [...lines];
    arr[i] = { ...row, expected, diff: Number(row.counted||0) - Number(expected||0) };
    await updateDoc(doc(db,"cycle_counts", id), { lines: arr });
    setSheet({ ...sheet, lines: arr });
  };

  const post = async () => {
    if (sheet?.status === "adjusted") return alert("Zaten post edilmiş veya geçersiz durum");
    if (!confirm("Sayımı post edeceksiniz. Farklar stoklara ± olarak işlenecek. Onaylıyor musunuz?")) return;
    for (const l of lines) {
      const expected = typeof l.expected === "number" ? l.expected : await getBalanceOnce(l.sku, l.loc);
      const diff = Number(l.counted||0) - Number(expected||0);
      if (!diff) continue;
      await postMovement({ sku: l.sku, qty: diff, loc: l.loc, source: "cyclecount", ref: sheet.code });
    }
    await updateDoc(doc(db,"cycle_counts", id), { status: "adjusted" });
    alert("Post edildi."); router.replace("/m/counts");
  };

  if (!sheet) return <div className="min-h-[100dvh] bg-black text-white p-4">Yükleniyor…</div>;

  const readonly = sheet.status === "adjusted";

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-4">
      <div className="flex items-center gap-2">
        <div className="text-xl font-semibold">{sheet.code}</div>
        <div className="ml-auto text-xs text-white/60">{sheet.status}</div>
      </div>
      <div className="text-xs text-white/60">Tarih: {sheet.date}</div>

      {/* Kamera ile Barkod Tara */}
      <ProBarcodeScanner
        onDetected={async (code) => {
          const matchSku = await skuFromBarcode(code);
          const finalSku = matchSku ?? code;
          setSku(finalSku);
          const n = Number(qty || 1);
          setQty(String(n));
          await addOrUpdate(); // otomatik ekle
        }}
        deviceId={camId}
        setDeviceId={setCamId}
        inset={0.15}
        fps={24}
        sampleMs={90}
      />

      {/* Hızlı giriş (tara/yaz) */}
      <div className="grid grid-cols-3 gap-2">
        <input value={sku} onChange={e=>setSku(e.target.value)} placeholder="SKU"
               className="col-span-1 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-3 text-sm" disabled={readonly}/>
        <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="Lokasyon"
               className="col-span-1 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-3 text-sm" disabled={readonly}/>
        <input value={qty} onChange={e=>setQty(e.target.value.replace(/\D/g,""))} placeholder="Adet"
               inputMode="numeric"
               className="col-span-1 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-3 text-sm" disabled={readonly}/>
      </div>
      <button onClick={addOrUpdate} disabled={readonly}
              className="w-full rounded-2xl bg-amber-700 py-3 text-lg font-semibold active:scale-[.98] disabled:opacity-50">
        Ekle/Güncelle
      </button>

      {/* Satırlar */}
      <div className="space-y-2">
        {lines.map((l,i)=>(
          <div key={i} className="rounded-2xl bg-zinc-900 border border-zinc-700 p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">{l.sku}</div>
              <div className="text-xs text-white/60">{l.loc || "-"}</div>
            </div>
            <div className="text-xs text-white/70 mt-1">Sayım: <b>{l.counted ?? 0}</b></div>
            <div className="text-xs text-white/60 mt-1">
              Beklenen: {typeof l.expected==="number" ? l.expected : (
                <button onClick={()=>fetchExpected(i)} className="px-2 py-1 rounded bg-white/10">Getir</button>
              )}
              {typeof l.diff==="number" && (
                <span className={`ml-2 ${l.diff===0 ? "text-white/60" : l.diff>0 ? "text-emerald-400" : "text-rose-400"}`}>
                  Fark: {l.diff}
                </span>
              )}
            </div>
          </div>
        ))}
        {!lines.length && <div className="text-center text-white/50 py-10 text-sm">Henüz satır yok</div>}
      </div>

      {sheet.status !=="adjusted" && (
        <button onClick={post}
                className="w-full rounded-2xl bg-indigo-600 py-3 text-lg font-semibold active:scale-[.98]">
          Post Et (± Uygula)
        </button>
      )}
    </div>
  );
}
