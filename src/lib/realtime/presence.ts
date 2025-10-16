import { db } from "@/lib/firebase/config";
import { doc, setDoc } from "firebase/firestore";

export async function touchPresence(uid:string, page:string, device:"mobile"|"desktop"){
  if (!uid) return;
  await setDoc(doc(db,"presence", uid), { at: Date.now(), page, device }, { merge:true });
}
