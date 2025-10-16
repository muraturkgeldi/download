export type Bc = { sym:"CODE128"|"CODE39"|"ITF"|"QR"; data:string; x:number;y:number; w:number; h:number; module?:number; readable?:boolean };
export function barcodeScore(b:Bc){
  if (b.sym==="QR"){
    const m = b.module || Math.max(2, Math.floor(Math.min(b.w,b.h)/41)); // V3~41 modül
    const quiet = Math.min(b.x, b.y, b.w, b.h) >= 4*m ? 1 : 0.6;
    const modOk = m>=2 ? 1 : 0.5;
    const size = Math.min(b.w,b.h)>= 21*m ? 1 : 0.7;
    return Math.round(100*(0.35*quiet + 0.45*size + 0.2*modOk));
  } else {
    const m = b.module || Math.max(2, Math.floor(b.w / Math.max(30, b.data.length*11))); // kaba
    const quietL = b.x>=10*m, quietR = true; // basit — soldan bak
    const heightOk = b.h >= 15*m;
    const density = (b.data.length*11*m) <= b.w;
    const score = (quietL?0.25:0.1) + (heightOk?0.35:0.15) + (density?0.30:0.1) + (m>=2?0.10:0.05);
    return Math.round(score*100);
  }
}
