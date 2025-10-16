"use client";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import type { ShiftConf } from "@/lib/shifts";

const EMPTY_CONFIG: ShiftConf = {
  active: false,
  default: { start: "08:00", end: "18:00", workDays: [1, 2, 3, 4, 5] },
  custom: [],
  policy: {
    offHoursMode: "low-enforce",
    offHoursLimitKph: 3,
  },
};

export default function ShiftsSettingsPage() {
  const [cfg, setCfg] = useState<ShiftConf>(EMPTY_CONFIG);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const snap = await getDoc(doc(db, "shifts_config", "global"));
      if (snap.exists()) {
        setCfg(snap.data() as ShiftConf);
      }
    })();
  }, []);

  const save = async () => {
    setBusy(true);
    await setDoc(doc(db, "shifts_config", "global"), cfg, { merge: true });
    setBusy(false);
    alert("Ayarlar kaydedildi.");
  };

  return (
    <div className="p-4 space-y-4 text-sm">
      <h1 className="text-lg font-semibold">Vardiya ve Mesai Ayarları</h1>

      <div className="space-y-2 rounded-xl p-3 bg-white/5">
        <div className="font-medium">Mesai Dışı Politika</div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="offp"
              checked={cfg.policy?.offHoursMode === "low-enforce"}
              onChange={() =>
                setCfg({
                  ...cfg,
                  policy: { ...cfg.policy, offHoursMode: "low-enforce" },
                })
              }
            />
            Düşük limit uygula
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="offp"
              checked={cfg.policy?.offHoursMode === "skip"}
              onChange={() =>
                setCfg({
                  ...cfg,
                  policy: { ...cfg.policy, offHoursMode: "skip" },
                })
              }
            />
            Kontrol etme (skip)
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="offp"
              checked={cfg.policy?.offHoursMode === "block"}
              onChange={() =>
                setCfg({
                  ...cfg,
                  policy: { ...cfg.policy, offHoursMode: "block" },
                })
              }
            />
            Bloke et (block)
          </label>
        </div>
        {cfg.policy?.offHoursMode === "low-enforce" && (
          <div className="flex items-center gap-2">
            <span>Mesai dışı limit (km/s):</span>
            <input
              type="number"
              min={1}
              max={10}
              value={cfg.policy?.offHoursLimitKph ?? 3}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  policy: {
                    ...cfg.policy,
                    offHoursLimitKph: Number(e.target.value || 3),
                  },
                })
              }
              className="px-2 py-1 rounded bg-white/10 w-20"
            />
          </div>
        )}
      </div>
      
      <button onClick={save} disabled={busy} className="px-4 py-2 rounded bg-emerald-600 disabled:opacity-50">
        {busy ? "Kaydediliyor..." : "Kaydet"}
      </button>

    </div>
  );
}
