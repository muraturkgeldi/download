
import { liveReroute } from "@/lib/google"; // Directions API çağrısı
let t:number|undefined, last=0;
export async function maybeReroute({
  cur, dest, waypoints, route, deviationRatio
}:{cur:{lat:number;lng:number}; dest:{lat:number;lng:number}; waypoints?:{lat:number;lng:number}[]; route:{lat:number;lng:number}[]; deviationRatio:number;}){
  const now=Date.now();
  if (deviationRatio < 0.10) return null;       // %10 altı sessiz
  if (now - last < 180000) return null;         // 3 dk soğuma
  clearTimeout(t);                              
  return new Promise(resolve=>{
    t = window.setTimeout(async ()=>{
      last = Date.now();
      try{
        const newPath = await liveReroute(cur, dest, waypoints||[]);
        resolve(newPath);
      }catch{ resolve(null); }
    }, 4000); // 4 sn debounce
  });
}

      