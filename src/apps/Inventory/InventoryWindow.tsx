"use client";
import { useEffect, useMemo, useState } from "react";
import { watchBalances, type BalanceRow } from "@/lib/stock";

export default function InventoryWindow() {
  const [rows, setRows] = useState<BalanceRow[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const off = watchBalances(setRows);
    return () => off();
  }, []);

  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter(r =>
      r.sku.toLowerCase().includes(t) ||
      (r.loc ?? "").toLowerCase().includes(t)
    );
  }, [rows, filter]);

  // SKU toplami
  const totals = useMemo(() => {
    const m = new Map<string, number>();
    shown.forEach(r => m.set(r.sku, (m.get(r.sku) ?? 0) + r.qty));
    return m;
  }, [shown]);

  return (
    <div className="w-full h-full flex">
      <div className="w-[60%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input
            value={filter}
            onChange={(e)=>setFilter(e.target.value)}
            placeholder="Ara (SKU / Lokasyon)"
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"
          />
        </div>

        <table className="w-full border-collapse">
          <thead className="text-left text-white/70">
            <tr className="[&>th]:py-2 [&>th]:pr-2">
              <th>SKU</th><th>Lokasyon</th><th>Miktar</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-2 pr-2">{r.sku}</td>
                <td className="pr-2">{r.loc ?? "-"}</td>
                <td className="pr-2">{r.qty}</td>
              </tr>
            ))}
            {!shown.length && (
              <tr><td colSpan={3} className="text-center text-white/60 py-6">Kayıt yok</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="w-[40%] p-3 text-sm">
        <div className="font-medium mb-2">SKU Toplamları</div>
        <table className="w-full border-collapse">
          <thead className="text-left text-white/70">
            <tr className="[&>th]:py-2 [&>th]:pr-2"><th>SKU</th><th>Toplam</th></tr>
          </thead>
          <tbody>
            {Array.from(totals.entries()).map(([sku, qty]) => (
              <tr key={sku} className="border-t border-white/10">
                <td className="py-2 pr-2">{sku}</td>
                <td className="pr-2">{qty}</td>
              </tr>
            ))}
            {!totals.size && (
              <tr><td colSpan={2} className="text-center text-white/60 py-6">Toplam yok</td></tr>
            )}
          </tbody>
        </table>
        <div className="mt-3 text-xs text-white/60">
          Not: Bu bakiyeler tamamen <b>ledger</b> (hareket defteri) üzerinden hesaplanır.
        </div>
      </div>
    </div>
  );
}
