"use client";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { features } from "@/config/features";
import { useAppStore } from "@/hooks/useAppStore";

export default function FeatureButton({ id, onClick, children }: { id: keyof typeof features; onClick: () => void; children: React.ReactNode }) {
  const f = features[id];
  const { uid } = useAppStore(s => s.session);
  const [lvl, setLvl] = useState(0);

  useEffect(() => {
    if (!uid) return;
    const unsub = onSnapshot(doc(db, "user_scores", uid), s => setLvl(s.data()?.level || 0));
    return () => unsub();
  }, [uid]);

  const locked = lvl < f.unlockLevel;

  return (
    <button disabled={locked} onClick={onClick}
      title={locked ? `Seviye ${f.unlockLevel} gerekli` : f.name}
      className={`px-3 py-2 rounded-xl w-full ${locked ? "bg-gray-700 text-gray-400 cursor-not-allowed" : "bg-emerald-600 text-white"}`}>
      {children} {locked && `(Lv.${f.unlockLevel})`}
    </button>
  );
}
