
let samples:number[] = [];
let lastReroute = 0;

export function pushDeviation(ratio:number){
  samples.push(ratio);
  if (samples.length>20) samples.shift();      // kayar pencere
  const avg = samples.reduce((a,b)=>a+b,0)/samples.length;
  const now = Date.now();
  const COOL = 3*60*1000;                      // 3 dk soğuma
  if (avg > 0.10 && (now - lastReroute) > COOL){
    lastReroute = now;
    return { shouldReroute:true, avg };
  }
  return { shouldReroute:false, avg };
}
