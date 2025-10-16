"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useRouter } from "next/navigation";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";
import LocationGuide from "@/components/LocationGuide";
import { parseLocPayload } from "@/lib/locqr";
import { completePickingTaskServer } from "@/lib/taskComplete";
import { updateTaskStatus } from "@/lib/safeUpdate";
import { auditLog } from "@/lib/audit";
import { tryLock, releaseLock } from "@/lib/locks";
import { useAppStore } from "@/hooks/useAppStore";


async function skuFromBarcode(code: string): Promise<string | null> {
  const snap = await getDocs(query(collection(db, "products"), where("barcodes", "array-contains", code)));
  if (!snap.empty) {
    const p = snap.docs[0].data() as any;
    return p.sku as string;
  }
  return null;
}

export default function PickingTaskDetail({ params }: { params: { id: string } }) {
  const id = params.id;
  const router = useRouter();
  const uid = useAppStore(s => s.session.uid);
  const [t, setT] = useState<any>(null);
  const [qty, setQty] = useState<string>("");
  const [camId, setCamId] = useState<string | null>(null);
  const [scanOk, setScanOk] = useState<boolean | null>(null);
  const [scanMsg, setScanMsg] = useState<string>("");
  const [locOk, setLocOk] = useState<boolean | null>(null);
  const [camIdLoc, setCamIdLoc] = useState<string | null>(null);

  useEffect(() => {
    getDoc(doc(db,"picking_tasks", id)).then(s => {
      const d = s.data();
      if (d) { setT({ id: s.id, ...d }); setQty(String(d.qty ?? 0)); }
    });
  }, [id]);

  const start = async () => {
    if (!uid || !t?.from) return;
    if (!(await tryLock(t.from, uid))) {
      alert("Lokasyon başka operatörde!");
      return;
    }
    await updateTaskStatus("picking_tasks", id, t, "in_progress");
    if (navigator.vibrate) navigator.vibrate(20);
    await auditLog({ type:"picking", taskId: id, action:"start", by: 'user-id-placeholder', data:{ from: t.from, sku: t.sku }});
  };

  const complete = async () => {
    const picked = Number(qty||0);
    try {
      await completePickingTaskServer(id, picked);
      if (uid && t?.from) {
        await releaseLock(t.from, uid);
      }
      if (navigator.vibrate) navigator.vibrate([30,30,30]);
      router.replace("/m/tasks");
    } catch (e:any) {
      alert(e?.message || "Tamamlama hatası");
    }
  };

  if (!t) return <div className="min-h-[100dvh] bg-black text-white p-4">Yükleniyor…</div>;

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-4">
      <div className="text-xl font-semibold">{t.code}</div>
      <div className="text-sm text-white/70">{t.sku} — {t.desc ?? ""}</div>
      <div className="text-sm text-white/60">Kaynak: <b>{t.from ?? "-"}</b></div>
      
      <LocationGuide from={null} to={t?.from} />

      <div className="mt-2 space-y-1">
        <div className="text-xs text-white/60">Lokasyon Doğrulama (LOC QR tara)</div>
        <ProBarcodeScanner
          deviceId={camIdLoc}
          setDeviceId={setCamIdLoc}
          inset={0.22}
          fps={24}
          sampleMs={120}
          successPauseMs={600}
          onDetected={(code) => {
            const loc = parseLocPayload(code);
            if (loc && t?.from && loc.toUpperCase() === String(t.from).toUpperCase()) {
              setLocOk(true);
            } else {
              setLocOk(false);
            }
          }}
        />
        {locOk !== null && (
          <div className={`text-xs ${locOk ? "text-emerald-400" : "text-rose-400"}`}>
            {locOk ? "Lokasyon doğrulandı" : "Yanlış lokasyon"}
          </div>
        )}
      </div>
      
      <div className="space-y-2">
        <ProBarcodeScanner
          onDetected={async (code) => {
            const resolved = (await skuFromBarcode(code)) ?? code;
            if (!t) return;
            if (resolved === t.sku) {
              setScanOk(true);
              setScanMsg(`OK: ${code} → ${resolved}`);
              setQty(String((Number(qty||0) + 1)));
            } else {
              setScanOk(false);
              setScanMsg(`YANLIŞ: ${code} → ${resolved} ≠ ${t.sku}`);
            }
          }}
          deviceId={camId}
          setDeviceId={setCamId}
          inset={0.18}       // daha dar pencere
          fps={24}
          sampleMs={100}
          successPauseMs={700}
          debounceSameMs={1000}
        />
        {scanOk !== null && (
          <div className={`text-xs ${scanOk ? "text-emerald-400" : "text-rose-400"}`}>{scanMsg}</div>
        )}
      </div>

      <div className="space-y-1">
        <label className="text-xs text-white/60">Toplanan Adet</label>
        <input value={qty} onChange={e=>setQty(e.target.value.replace(/\D/g,""))}
               inputMode="numeric"
               className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-3 text-lg" />
      </div>

      <div className="flex gap-2">
        {t.status==="pending" && (
          <button onClick={start} className="flex-1 rounded-2xl bg-blue-600 py-3 text-lg font-semibold active:scale-[.98]">
            Başla
          </button>
        )}
        <button
          onClick={complete}
          disabled={scanOk !== true || locOk !== true} // SKU ve LOC ikisi de doğru olmalı
          className="flex-1 rounded-2xl bg-rose-600 py-3 text-lg font-semibold active:scale-[.98] disabled:bg-rose-900/60 disabled:text-white/40"
        >
          Tamamla
        </button>
      </div>
    </div>
  );
}
