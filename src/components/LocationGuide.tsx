"use client";
import { locToPoint } from "@/lib/locationMap";

export default function LocationGuide({ from, to }: { from?: string; to?: string }) {
  const a = locToPoint(from); const b = locToPoint(to);
  if (!b) return null;
  const dx = a ? b.x - a.x : 0;
  const dy = a ? b.y - a.y : 0;

  const steps: string[] = [];
  if (dx !== 0) steps.push(`${dx > 0 ? "Sağa" : "Sola"} ${Math.abs(dx)} koridor`);
  if (dy !== 0) steps.push(`${dy > 0 ? "İleri" : "Geri"} ${Math.abs(dy)} raf`);
  if (!steps.length) steps.push("Buradasın ✅");

  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-2 text-xs">
      <div className="font-medium mb-1">Lokasyon Rehberi</div>
      <div className="flex gap-2 flex-wrap">
        {steps.map((s,i)=>(
          <span key={i} className="px-2 py-1 rounded bg-white/10">{s}</span>
        ))}
      </div>
      <div className="text-white/50 mt-1">Hedef: <b>{to ?? "-"}</b></div>
    </div>
  );
}
