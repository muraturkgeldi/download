type BcInput = { sym:"CODE128"|"CODE39"|"ITF"; data:string; box:{w:number;h:number}; minModule?:number; maxModule?:number; minHeight?:number };
export function fitLinearBarcode(i:BcInput){
  const encPerChar = i.sym==="CODE128" ? 11 : i.sym==="CODE39" ? 16 : 14; // kabaca
  const chars = Math.max(1, i.data.length);
  const quiet = 20; // px (sol+sağ toplam ~20)
  const minM = i.minModule ?? 2, maxM = i.maxModule ?? 6;
  // modül = genişliğe göre: (W-quiet) / (encPerChar * chars)
  const mW = (i.box.w - quiet) / (encPerChar * chars);
  const module = Math.max(minM, Math.min(maxM, Math.floor(mW)));
  const height = Math.max(i.minHeight ?? module*15, Math.min(i.box.h, i.box.h));
  return { module, height }; // ZPL: ^BY,,,module ; TSPL: BARCODE ...,height ; PPLB: THICK
}

export function fitQR(dataLen:number, box:number, minM=2, maxM=8){
  // ~41 modüllü V3 varsayımıyla pragmatik yaklaşım
  const mod = Math.max(minM, Math.min(maxM, Math.floor(box/41)));
  return { module: mod };
}
