// src/hooks/useLogs.ts
import { useEffect, useState, useRef } from "react";
import { collection, query, orderBy, limit, onSnapshot, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export interface LogEntry {
  id: string;
  action: string;
  details: any;
  userId: string;
  timestamp: any;
}

export function useLogs(opts?: { action?: string | null; userId?: string | null; limitCount?: number }) {
  const { action = null, userId = null, limitCount = 200 } = opts || {};
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setLoading(true);
    try {
      let q = query(collection(db, "system_logs"), orderBy("timestamp", "desc"), limit(limitCount));

      // Basit filtre: action veya userId varsa ekleyelim
      if (action && userId) {
        q = query(collection(db, "system_logs"), where("action", "==", action), where("userId", "==", userId), orderBy("timestamp", "desc"), limit(limitCount));
      } else if (action) {
        q = query(collection(db, "system_logs"), where("action", "==", action), orderBy("timestamp", "desc"), limit(limitCount));
      } else if (userId) {
        q = query(collection(db, "system_logs"), where("userId", "==", userId), orderBy("timestamp", "desc"), limit(limitCount));
      }

      const unsub = onSnapshot(
        q,
        (snap) => {
          const arr: LogEntry[] = [];
          snap.forEach((doc) => {
            arr.push({ id: doc.id, ...(doc.data() as any) } as LogEntry);
          });
          setLogs(arr);
          setLoading(false);
        },
        (err) => {
          console.error("useLogs onSnapshot error:", err);
          setError(String(err));
          setLoading(false);
        }
      );

      unsubRef.current = unsub;
      return () => {
        unsub && unsub();
        unsubRef.current = null;
      };
    } catch (err: any) {
      setError(String(err));
      setLoading(false);
      return () => {};
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, userId, limitCount]);

  return { logs, loading, error, unsubscribe: () => unsubRef.current && unsubRef.current() };
}
