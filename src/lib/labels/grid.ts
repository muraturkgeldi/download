type GridOpt = { rows:number; cols:number; w:number; h:number; gap:number; prefix?:string };
export function expandCartonGrid(opt:GridOpt, startX:number, startY:number, seq:()=>string){
  // ZPL çıktısı üret: her hücreye Code128 ve readable metin
  let out="^FWN";
  for (let r=0;r<opt.rows;r++){
    for (let c=0;c<opt.cols;c++){
      const x = startX + c*(opt.w+opt.gap);
      const y = startY + r*(opt.h+opt.gap);
      const code = seq();
      out += `^FO${x},${y}^BCN,${opt.h-20},Y,N,N^FD${code}^FS`;
      out += `^FO${x},${y+opt.h-6}^A0N,18,18^FD${code}^FS`;
    }
  }
  return out;
}
