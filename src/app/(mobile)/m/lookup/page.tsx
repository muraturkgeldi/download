"use client";
import { useState } from "react";
import ScanField from "@/components/mobile/ScanField";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export default function LookupPage() {
  const [sku, setSku] = useState("");
  const [info, setInfo] = useState<any | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const find = async () => {
    try {
      setMsg(null); setInfo(null);
      const qx = query(collection(db, "products"), where("sku", "==", sku.trim()), limit(1));
      const snap = await getDocs(qx);
      if (snap.empty) { setMsg("Ürün bulunamadı"); return; }
      setInfo(snap.docs[0].data());
    } catch (e: any) {
      setMsg(e?.message ?? "Hata");
    }
  };

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-4">
      <h1 className="text-xl font-semibold">Ürün Sorgu</h1>
      <ScanField label="SKU/Barkod" value={sku} onChange={setSku} onSubmit={find} />
      <button onClick={find} className="w-full rounded-2xl bg-sky-600 py-3 text-lg font-semibold active:scale-[.98]">
        Sorgula
      </button>

      {info && (
        <div className="rounded-xl border border-zinc-700 p-3 text-sm text-gray-200">
          <div><b>SKU:</b> {info.sku}</div>
          <div><b>Ad:</b> {info.name ?? "-"}</div>
          <div><b>Stok:</b> {info.stock ?? 0}</div>
          <div><b>Min Stok:</b> {info.minStock ?? 0}</div>
        </div>
      )}
      {msg && <div className="text-sm text-gray-300">{msg}</div>}
    </div>
  );
}
