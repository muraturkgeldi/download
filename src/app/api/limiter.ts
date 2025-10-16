const bucket = new Map<string,{t:number; tokens:number}>();
export function allowHit(key:string, rate=10, perMs=10000){
  const now = Date.now(); const b = bucket.get(key) || { t:now, tokens: rate };
  const refill = Math.floor((now - b.t)/perMs) * rate;
  b.tokens = Math.min(rate, b.tokens + Math.max(0, refill)); b.t = now;
  if (b.tokens<=0){ bucket.set(key,b); return false; }
  b.tokens--; bucket.set(key,b); return true;
}
