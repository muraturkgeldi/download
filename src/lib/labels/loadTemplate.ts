import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";

export async function loadDefaultTemplate(name:string){
  const s = await getDocs(query(
    collection(db,"label_templates"),
    where("name","==", name),
    where("isDefault","==", true),
    orderBy("version","desc"), limit(1)
  ));
  return s.empty ? null : { id:s.docs[0].id, ...(s.docs[0].data() as any) };
}
