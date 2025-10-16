"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function getArgoxProfile(){
  const cfg = await getDoc(doc(db,"org_settings","main"));
  const p = (cfg.data()?.printers?.ARGOX_MAIN)||{ host:"10.0.0.41", port:9100, lang:"PPLB" };
  return p as { host:string; port:number; lang:"PPLB"|"PPLA"|"ZPL"|"TSPL" };
}
