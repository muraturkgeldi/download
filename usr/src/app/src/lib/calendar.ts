import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export type Holiday = { date:string; name:string; type:"official"|"religious"|"company"; scope:"org"|"site"; siteIds?:string[] };
export type Leave = { userId:string; start:string; end:string; partial?:{from:string;to:string}; status:string };

export function dayKey(d=new Date(), tz="Europe/Istanbul"){
  const fmt = new Intl.DateTimeFormat("tr-TR",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"});
  const p = Object.fromEntries(fmt.formatToParts(d).map(x=>[x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}`; // YYYY-MM-DD
}

export async function isHoliday(dateKey:string, siteId?:string){
  const y = dateKey.slice(0,4);
  const s = await getDoc(doc(db,"settings","calendar"));
  const tz = s.exists() ? (s.data() as any).timeZone || "Europe/Istanbul" : "Europe/Istanbul";
  const snap = await getDoc(doc(db, "holidays/"+y, dateKey));
  if (!snap.exists()) return { holiday:false, tz };
  const h = snap.data() as Holiday;
  if (h.scope==="site" && siteId && !(h.siteIds||[]).includes(siteId)) return { holiday:false, tz };
  return { holiday:true, tz, holidayDoc:h };
}

export async function isUserOnLeave(userId:string, dateKey:string){
  const q = query(collection(db,"leaves"),
    where("userId","==",userId),
    where("status","==","approved"),
    where("start","<=",dateKey),
    where("end",">=",dateKey)
  );
  const s = await getDocs(q);
  if (s.empty) return { onLeave:false };
  // (İstenirse partial saat kontrolü eklersin)
  return { onLeave:true, leave: s.docs[0].data() as Leave };
}
