import { db } from "@/lib/firebase/config";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

export async function logVersion(kind:"template"|"asset", id:string, data:any, note?:string){
  await addDoc(collection(db, "versions"), {
    kind, id, at: serverTimestamp(), note: note||null,
    data, // tüm snapshot (body/fields)
  });
}
