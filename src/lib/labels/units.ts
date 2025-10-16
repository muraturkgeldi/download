export type Dpi = 203|300|600;
/** 1 inç = 25.4 mm; px = mm * (dpi/25.4) */
export function mm2px(mm:number, dpi:Dpi){ return Math.round(mm * (dpi/25.4)); }
/** Etiket boyutunu mm gir, px döner */
export function labelPx(size:{wmm:number; hmm:number; dpi:Dpi}){
  return { w: mm2px(size.wmm, size.dpi), h: mm2px(size.hmm, size.dpi) };
}
