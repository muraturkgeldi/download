"use client";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

const carrierPoolMap:Record<string,string> = {
  "INHOUSE": "PACK",
  "KARGO":   "DISPATCH",
  "THIRDPARTY":"DISPATCH"
};

export async function pickPrinterForCarrier(carrier:string){
  const pool = carrierPoolMap[carrier] || "PACK";
  const qs = await getDocs(query(collection(db,"printers"), where("pool","==", pool)));
  const list = qs.docs.map(d=>({ id:d.id, ...(d.data() as any)}));

  // basit heuristik: online olan ve TSPL/ZPL uyumlu
  const ok = list.filter(p=> p.online!==false && (p.lang==="TSPL"||p.lang==="ZPL"));
  // round-robin için localStorage sayaç
  const key=`printer_rr_${pool}`; const n=Number(localStorage.getItem(key)||0);
  const chosen = ok.length ? ok[n % ok.length] : list[0];
  localStorage.setItem(key, String(n+1));
  return chosen;
}
