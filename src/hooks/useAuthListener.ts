"use client";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/config";
import { useAppStore } from "@/hooks/useAppStore";

export function useAuthListener() {
  const setReady = useAppStore((s) => s.setReady);
  const setSession = useAppStore((s) => s.setSession);

  useEffect(() => {
    const offAuth = onAuthStateChanged(auth, (u) => {
      if (!u) {
        setSession({ uid: null, email: null, role: null, isLocked: false, pinEnabled: false });
        setReady(true);
        return;
      }
      setSession({ uid: u.uid, email: u.email ?? null });

      // users/{uid} (role vb.)
      const offUser = onSnapshot(doc(db, "users", u.uid), (snap) => {
        const role = (snap.data()?.role ?? "user") as "admin" | "user";
        setSession({ role });
      });

      // users/{uid}/security (pinEnabled, isLocked)
      const offSec = onSnapshot(doc(db, "users", u.uid), (snap) => {
        const d = snap.data() || {};
        setSession({ pinEnabled: !!d.pinEnabled, isLocked: !!d.locked });
        setReady(true);
      });

      return () => {
        offUser();
        offSec();
      };
    });

    return () => offAuth();
  }, [setReady, setSession]);
}
