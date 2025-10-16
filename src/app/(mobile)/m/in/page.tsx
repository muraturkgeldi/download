"use client";

import { useState } from "react";
import ScanField from "@/components/mobile/ScanField";
import { commitMoveBySku } from "@/lib/inventory";

export default function InPage() {
  const [sku, setSku] = useState("");
  const [qty, setQty] = useState<string>("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const n = Number(qty);
    if (!sku || !n || n <= 0) { setMsg("SKU ve pozitif adet gerekli"); return; }
    try {
      setBusy(true);
      await commitMoveBySku(sku.trim(), n, "in");
      setMsg(`✅ ${sku} +${n} giriş yapıldı`);
      setSku(""); setQty("");
      if (navigator.vibrate) navigator.vibrate(30);
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Hata"}`);
      if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-4">
      <h1 className="text-xl font-semibold">Stok Girişi</h1>
      <ScanField label="SKU/Barkod" value={sku} onChange={setSku} onSubmit={() => {}} />
      <div className="space-y-1">
        <label className="text-sm text-gray-300">Adet</label>
        <input
          value={qty}
          onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          inputMode="numeric"
          className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-3 text-lg"
          placeholder="0"
        />
      </div>
      <button
        onClick={submit}
        disabled={busy}
        className="w-full rounded-2xl bg-emerald-600 py-3 text-lg font-semibold disabled:opacity-60 active:scale-[.98]"
      >
        {busy ? "İşleniyor…" : "Girişi Kaydet"}
      </button>
      {msg && <div className="text-sm text-gray-300">{msg}</div>}
    </div>
  );
}
