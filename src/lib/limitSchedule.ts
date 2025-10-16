
export type Zone = { name:string; limitKph:number; schedule?:Sched[]; tz?:string; polygon:{lat:number;lng:number}[] };
type Sched = { days:number[]; start:string; end:string; limitKph:number };

function inRangeLocal(t:Date, startHHMM:string, endHHMM:string){
  const [sh,sm]=startHHMM.split(":").map(Number);
  const [eh,em]=endHHMM.split(":").map(Number);
  const cur = t.getHours()*60 + t.getMinutes();
  const s   = sh*60 + sm, e = eh*60 + em;
  if (s<=e) return cur>=s && cur<=e;       // aynı gün
  return cur>=s || cur<=e;                 // gece taşması (örn 22:00-06:00)
}

export function activeLimit(zone:Zone, now = new Date()){
  // varsayılan
  let lim = zone.limitKph ?? 6;
  if (!zone.schedule?.length) return lim;
  const dow = now.getDay(); // 0:pazar
  for (const r of zone.schedule){
    if (!r.days.includes(dow)) continue;
    if (inRangeLocal(now, r.start, r.end)) { lim = r.limitKph; break; }
  }
  return lim;
}
