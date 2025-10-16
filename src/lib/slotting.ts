// ABC: A=3, B=2, C=1; hız: son 30g tamamlanan qty; ergonomi: lokasyon skoru (alçak/ön)
export type SlotScore = { sku:string; loc:string; score:number; reasons:string[] };

export function abcWeight(cls:"A"|"B"|"C"){ return cls==="A"?3:cls==="B"?2:1; }
export function ergonomics(loc:string){
  // Örnek: A koridoru = ön, 1-2 raf = alçak
  const m = loc.toUpperCase().match(/^([A-Z]+)(\d+)/);
  const aisle = m?.[1]||"Z";
  const rack  = Number(m?.[2]||99);
  const front = /^(A|B|C)$/.test(aisle) ? 1 : 0;          // ön tarafta ise +1
  const low   = rack<=2 ? 1 : 0;                          // alçakta ise +1
  return front + low;                                     // 0–2
}

export function slotScore(sku:string, loc:string, opts:{abc:"A"|"B"|"C"; velocity:number}): SlotScore {
  const wABC = abcWeight(opts.abc);            // 1–3
  const wVel = Math.min(3, Math.ceil(opts.velocity/100)); // 0–3 (~100 qty/30g -> 1 puan)
  const wErg = ergonomics(loc);                // 0–2
  const score = wABC*2 + wVel*2 + wErg;        // 0–(3*2 + 3*2 + 2) = 14
  return { sku, loc, score, reasons:[`ABC ${opts.abc}`, `V${opts.velocity}`, `ERG${wErg}`] };
}
