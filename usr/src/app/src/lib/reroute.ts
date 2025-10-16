import { liveReroute } from "@/lib/google";

let samples: number[] = [];
let last = 0;
let timer: number | undefined;

export function pushDeviation(ratio: number){
  samples.push(ratio);
  if (samples.length > 20) samples.shift();
  const avg = samples.reduce((a,b)=>a+b,0)/samples.length;
  return avg;
}

export async function maybeReroute({
  cur, dest, waypoints, deviationRatio
}:{
  cur:{lat:number;lng:number};
  dest:{lat:number;lng:number};
  waypoints?:{lat:number;lng:number}[];
  deviationRatio:number;
}){
  const avg = pushDeviation(deviationRatio);
  const now = Date.now();
  if (avg < 0.10) return null;          // %10 altı: sessiz
  if (now - last < 180000) return null; // 3 dk soğuma
  clearTimeout(timer);
  return new Promise(resolve=>{
    timer = window.setTimeout(async ()=>{
      last = Date.now();
      try { resolve(await liveReroute(cur, dest, waypoints||[])); }
      catch { resolve(null); }
    }, 4000); // 4 sn debounce
  });
}
