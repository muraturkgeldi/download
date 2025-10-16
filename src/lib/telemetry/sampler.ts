let interval = 3000; // ms
let last = { x:0, y:0, ts:0 };

export function nextInterval(px:number,py:number, t:number){
  const dt = (t - last.ts)/1000 || 1;
  const v = Math.hypot(px-last.x, py-last.y)/dt;
  // hedef: 1–3 Hz
  if (v > 1.5) interval = Math.max(400, interval*0.7);   // hızlı → daha sık
  else if (v < 0.2) interval = Math.min(4000, interval*1.3); // yavaş → daha seyrek
  last = { x:px, y:py, ts:t };
  return interval;
}
