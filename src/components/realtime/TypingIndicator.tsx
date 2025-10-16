"use client";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { useAppStore } from "@/hooks/useAppStore";

export default function TypingIndicator({ docId }: { docId: string }) {
  const [typer, setTyper] = useState<{ by: string; at: number } | null>(null);
  const { uid } = useAppStore(s => s.session);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "typing", docId), snap => {
      const data = snap.data() as any;
      if (data && data.by !== uid && Date.now() - data.at < 30000) {
        setTyper(data);
      } else {
        setTyper(null);
      }
    });
    return () => unsub();
  }, [docId, uid]);

  if (!typer) return null;

  return (
    <div className="text-xs text-amber-400 animate-pulse">
      Kullanıcı {typer.by.slice(0, 6)}... yazıyor...
    </div>
  );
}
