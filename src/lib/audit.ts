import { db } from "@/lib/firebase/config";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

export type AuditEvent = {
  who: string; role: string; action: "read"|"write"|"print";
  entity: string; entityId?: string;
  fields?: string[]; // erişilen alan adları
  meta?: Record<string,any>;
};

export async function audit(ev: AuditEvent){
  try{
    await addDoc(collection(db,"audit_logs"), { ...ev, at: serverTimestamp() });
  }catch{ /* sessiz geç */ }
}
