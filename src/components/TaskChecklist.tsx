"use client";
import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

const CHECK_KEY = "forklift_check_done";

export default function TaskChecklist({ items }: { items: string[] }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [isDone, setIsDone] = useState(false);

  // Sabah 1 kez kontrol: her gün 08:00’de sıfırlanır
  useEffect(() => {
    const todayKey = `${CHECK_KEY}_${new Date().toISOString().slice(0, 10)}`;
    const done = localStorage.getItem(todayKey);
    if (done) setIsDone(true);
  }, []);

  function toggleAll() {
    if (checked.length === items.length) setChecked([]);
    else setChecked([...items]);
  }

  function toggleItem(it: string) {
    setChecked((prev) =>
      prev.includes(it) ? prev.filter((x) => x !== it) : [...prev, it]
    );
  }

  function submitChecklist() {
    const todayKey = `${CHECK_KEY}_${new Date().toISOString().slice(0, 10)}`;
    localStorage.setItem(todayKey, "true");
    setIsDone(true);
    alert("Forklift kontrol listesi kaydedildi ✅");
  }

  if (isDone)
    return (
      <div className="p-3 text-green-500 text-sm">
        ✅ Forklift kontrolü bugün zaten tamamlanmış.
      </div>
    );

  return (
    <div className="p-4 space-y-4 border border-white/10 rounded-xl">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">Forklift Günlük Kontrol Listesi</h2>
        <Button variant="secondary" onClick={toggleAll}>
          {checked.length === items.length ? "Tümünü Kaldır" : "Tümünü Seç"}
        </Button>
      </div>

      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it} className="flex items-center gap-3">
            <Checkbox
              checked={checked.includes(it)}
              onCheckedChange={() => toggleItem(it)}
            />
            <span>{it}</span>
          </li>
        ))}
      </ul>

      <Button
        onClick={submitChecklist}
        disabled={checked.length !== items.length}
        className="bg-emerald-600 hover:bg-emerald-700 text-white"
      >
        Kontrolü Tamamla
      </Button>
    </div>
  );
}
