import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { dayKeyIstanbul } from "./dayKey";

export type ShiftConf = {
  active: boolean;
  default: { start:string; end:string; workDays:number[] };
  custom?: { name:string; start:string; end:string; days:number[] }[];
  policy?: { offHoursMode?: "low-enforce"|"skip"|"block"; offHoursLimitKph?: number };
};

function inRangeLocal(t:Date, start:string, end:string){
  const [sh,sm]=start.split(":").map(Number);
  const [eh,em]=end.split(":").map(Number);
  const cur = t.getHours()*60 + t.getMinutes();
  const s = sh*60 + sm, e = eh*60 + em;
  if (s<=e) return cur>=s && cur<=e;
  return cur>=s || cur<=e; // gece taşması
}

export async function getShiftConfig():Promise<ShiftConf|null>{
  const snap = await getDoc(doc(db,"shifts_config","global"));
  return snap.exists()? (snap.data() as ShiftConf) : null;
}

async function isHolidayTR(dayKey:string){
  const s = await getDoc(doc(db, `holidays/${dayKey.slice(0,4)}`, dayKey));
  return s.exists();
}

export async function getActiveShift(now = new Date()){
  const cfg = await getShiftConfig();
  const dk  = dayKeyIstanbul(now);
  const holiday = await isHolidayTR(dk);
  const pol = { offHoursMode: cfg?.policy?.offHoursMode ?? "low-enforce", offHoursLimitKph: cfg?.policy?.offHoursLimitKph ?? 3 };

  if (holiday) return { name:"Tatil (Resmi)", inWork:false, policy: pol };


  const dow = now.getDay();
  if (!cfg) return { name:"Default", inWork:false, policy: { offHoursMode:"low-enforce", offHoursLimitKph:3 } };

  // politika
  

  if (!cfg.active){
    const wd = cfg.default.workDays;
    const ok = wd.includes(dow) && inRangeLocal(now,cfg.default.start,cfg.default.end);
    return { name: ok ? "Mesai" : "Tatil", inWork: ok, policy: pol };
  }

  for (const s of cfg.custom||[]){
    if (s.days.includes(dow) && inRangeLocal(now,s.start,s.end))
      return { name:s.name, inWork:true, policy: pol };
  }
  return { name:"Tatil", inWork:false, policy: pol };
}
