import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type LogPayload = {
  action: string;       // "login" | "logout" | "stok_giris" | ...
  details?: any;
  userId?: string;
  severity?: "info" | "warn" | "error";
  module?: "auth" | "inventory" | "ui" | "system";
};

export async function logEvent(p: LogPayload) {
  const id = crypto.randomUUID();
  await setDoc(doc(collection(db, "system_logs"), id), {
    ...p,
    createdAt: serverTimestamp(),
  });
}
