import { addDoc, collection, doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export type Pickface = { sku:string; loc:string; min:number; max:number };
// kayıt: pickface/{sku}
export async function setPickface(x: Pickface){
  await setDoc(doc(db,"pickface", x.sku), x);
}
export async function getPickface(sku:string){
  const s = await getDoc(doc(db,"pickface", sku));
  return s.exists() ? (s.data() as Pickface) : null;
}
