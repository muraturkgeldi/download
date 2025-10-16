"use client";

import Link from "next/link";

export default function MobileHome() {
  return (
    <div className="min-h-[100dvh] bg-black text-white p-4">
      <header className="mb-4">
        <h1 className="text-xl font-bold">El Terminali</h1>
        <p className="text-sm text-gray-400">Hızlı işlemler</p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/m/in" className="rounded-2xl p-5 bg-emerald-700 active:scale-[.98]">
          <div className="text-lg font-semibold">Stok Girişi</div>
          <div className="text-xs text-emerald-100/80">Barkod + Adet</div>
        </Link>
        <Link href="/m/out" className="rounded-2xl p-5 bg-rose-700 active:scale-[.98]">
          <div className="text-lg font-semibold">Stok Çıkışı</div>
          <div className="text-xs text-rose-100/80">Barkod + Adet</div>
        </Link>
        <Link href="/m/lookup" className="rounded-2xl p-5 bg-sky-700 active:scale-[.98]">
          <div className="text-lg font-semibold">Ürün Sorgu</div>
          <div className="text-xs text-sky-100/80">SKU / Barkod</div>
        </Link>
        <Link href="/m/tasks" className="rounded-2xl p-5 bg-indigo-700 active:scale-[.98]">
          <div className="text-lg font-semibold">Görevler</div>
          <div className="text-xs text-indigo-100/80">Putaway / Picking</div>
        </Link>
        <Link href="/m/counts" className="rounded-2xl p-5 bg-amber-700 active:scale-[.98]">
          <div className="text-lg font-semibold">Sayım</div>
          <div className="text-xs text-amber-100/80">SKU/Lokasyon</div>
        </Link>
        <Link href="/?shell=desktop" className="rounded-2xl p-5 bg-zinc-700 active:scale-[.98]">
          <div className="text-lg font-semibold">Masaüstüne Geç</div>
          <div className="text-xs text-zinc-100/80">Tam ekran</div>
        </Link>
      </div>
    </div>
  );
}
