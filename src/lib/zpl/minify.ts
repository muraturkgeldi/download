export function minifyZpl(zpl:string){
  return zpl
    .replace(/[ \t]+/g," ")      // fazla boşluk
    .replace(/\n+/g,"\n")        // fazla newline
    .replace(/\^FX[^\n]*\n/g,"") // yorum satırları
    .trim();
}
/** 1460 bayt altında parçalar: MSS + pay */
export function chunkZpl(zpl:string, maxBytes=1400){
  const out:string[]=[]; let i=0;
  while (i<zpl.length){
    out.push(zpl.slice(i, i+maxBytes)); i+=maxBytes;
  }
  return out;
}
