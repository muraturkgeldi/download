
"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";

type DayPlan = { active: boolean; start: string; end: string };
type WeekPlan = Record<string, DayPlan>;

const defaultPlan: WeekPlan = {
  monday: { active: true, start: "08:00", end: "18:00" },
  tuesday: { active: true, start: "08:00", end: "18:00" },
  wednesday: { active: true, start: "08:00", end: "18:00" },
  thursday: { active: true, start: "08:00", end: "18:00" },
  friday: { active: true, start: "08:00", end: "18:00" },
  saturday: { active: false, start: "00:00", end: "00:00" },
  sunday: { active: false, start: "00:00", end: "00:00" },
};

export default function ScheduleSettings() {
  const [plan, setPlan] = useState<WeekPlan>(defaultPlan);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    getDoc(doc(db, "settings", "schedule")).then((snap) => {
      if (snap.exists()) {
        const data = snap.data() as any;
        setEnabled(!!data.enabled);
        setPlan({ ...defaultPlan, ...data.plan });
      }
    });
  }, []);

  async function save() {
    await setDoc(doc(db, "settings", "schedule"), {
      enabled,
      plan,
      updatedAt: new Date().toISOString(),
    });
    alert("Vardiya planı kaydedildi ✅");
  }

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold">🗓️ Çalışma Takvimi</h1>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        <span>Vardiya planını aktif et</span>
      </label>

      <table className="w-full text-sm border border-white/10 rounded-lg">
        <thead className="bg-white/10 text-left">
          <tr>
            <th className="px-3 py-2">Gün</th>
            <th className="px-3 py-2">Aktif</th>
            <th className="px-3 py-2">Başlangıç</th>
            <th className="px-3 py-2">Bitiş</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(plan).map(([day, d]) => (
            <tr key={day} className="border-t border-white/5">
              <td className="px-3 py-2 capitalize">{day}</td>
              <td className="px-3 py-2">
                <input
                  type="checkbox"
                  checked={d.active}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      [day]: { ...d, active: e.target.checked },
                    })
                  }
                />
              </td>
              <td className="px-3 py-2">
                <input
                  type="time"
                  value={d.start}
                  disabled={!d.active}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      [day]: { ...d, start: e.target.value },
                    })
                  }
                  className="bg-transparent border border-white/10 rounded px-2 py-1"
                />
              </td>
              <td className="px-3 py-2">
                <input
                  type="time"
                  value={d.end}
                  disabled={!d.active}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      [day]: { ...d, end: e.target.value },
                    })
                  }
                  className="bg-transparent border border-white/10 rounded px-2 py-1"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        onClick={save}
        className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
      >
        Kaydet
      </button>
    </div>
  );
}
