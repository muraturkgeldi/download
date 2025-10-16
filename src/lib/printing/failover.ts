import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function pickFallback(printer:any){
  const qs = await getDocs(query(collection(db,"printers"), where("pool","==", printer.pool)));
  const list = qs.docs.map(d=>({ id:d.id, ...(d.data() as any)}))
                      .filter(p=> p.id!==printer.id && p.lang===printer.lang && p.online!==false);
  return list[0] || null;
}
