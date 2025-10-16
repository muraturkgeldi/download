"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function MobileRoute({ params }: { params: { id: string } }) {
  const [route, setRoute] = useState<any>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    (async () => {
      const s = await getDoc(doc(db, "routes", params.id));
      if (s.exists()) {
        setRoute({ id: s.id, ...(s.data() as any) });
      } else {
        alert("Rota bulunamadı");
      }
    })();
  }, [params.id]);

  if (!route) return <div className="min-h-[100dvh] bg-black text-white p-4">Yükleniyor…</div>;

  const currentTaskId = route.taskIds[idx];
  const isLast = idx >= route.taskIds.length - 1;
  const next = () => setIdx(p => Math.min(p + 1, route.taskIds.length - 1));
  const prev = () => setIdx(p => Math.max(p - 1, 0));

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-4">
      <div className="text-xl font-semibold">{route.title}</div>
      <div className="text-xs text-white/60">
        Tip: {route.type} • Adım {idx + 1}/{route.taskIds.length}
      </div>

      <div className="rounded-2xl border border-white/10 p-3">
        <div className="text-sm mb-2">Göreve git</div>
        {route.type === "picking" ? (
          <Link href={`/m/tasks/picking/${currentTaskId}`} className="block rounded-xl bg-amber-700 px-4 py-3 text-center font-semibold active:scale-[.98]">Görev #{idx + 1}</Link>
        ) : (
          <Link href={`/m/tasks/putaway/${currentTaskId}`} className="block rounded-xl bg-emerald-700 px-4 py-3 text-center font-semibold active:scale-[.98]">Görev #{idx + 1}</Link>
        )}
      </div>

      <div className="flex gap-2">
        <button onClick={prev} disabled={idx === 0} className="flex-1 rounded-2xl bg-white/10 disabled:opacity-40 py-3">← Önceki</button>
        <button onClick={next} disabled={isLast} className="flex-1 rounded-2xl bg-white/10 disabled:opacity-40 py-3">Sonraki →</button>
      </div>
    </div>
  );
}
