type QrCfg = { ecc:"L"|"M"|"Q"|"H"; module:number; size:{w:number;h:number} };
type DmCfg = { module:number; rect?:boolean }; // ECC200 sabit

export function qrEccSuggest(dataLen:number, mod:number, size:{w:number;h:number}){
  // çok kaba kapasite/okunabilirlik dengesi:
  // mod (piksel) küçükse daha yüksek ECC öner, uzun veri ise düşür.
  // skor = okunabilirlik( mod, quiet ) - kapasite cezası( len )
  const quietOK = Math.min(size.w,size.h) >= (mod * 4 * 2); // 4 modül x 2 kenar
  const capPenalty = dataLen>120 ? 2 : dataLen>60 ? 1 : 0;
  const base = (mod>=3?2:0) + (quietOK?1:0) - capPenalty; // -2..+3
  if (base>=2) return "H";
  if (base>=1) return "Q";
  if (base>=0) return "M";
  return "L";
}

export function dmSuggest(mod:number){
  // DM için ECC200 sabit, öneri modül genişliği ve büyütme
  return { module: Math.max(2, mod) };
}
