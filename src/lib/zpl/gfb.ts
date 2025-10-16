import sharp from "sharp";

function rleHexRow(bits:Uint8Array):string{
  let hex=""; let i=0, width=bits.length;
  while (i<width){
    let byte=0; for(let b=0;b<8;b++){ byte |= ((bits[i+b]||0)&1) << (7-b); }
    let run=1; let j=i+8;
    while (j<width){
      let next=0; for(let b=0;b<8;b++){ next |= ((bits[j+b]||0)&1) << (7-b); }
      if (next!==byte || run>=400) break;
      run++; j+=8;
    }
    hex += run.toString(10) + byte.toString(16).padStart(2,"0").toUpperCase();
    i = j;
  }
  return hex;
}

export async function imageToGFB(buf:Buffer, opts?:{ width?:number; height?:number; threshold?:number; dither?:boolean }){
  const w = opts?.width, h = opts?.height;
  let img = sharp(buf).resize({ width:w, height:h, fit:"inside", withoutEnlargement:true }).greyscale();
  if (opts?.dither){ img = img.threshold(opts.threshold ?? 128, { dither: true }); }
  else { img = img.threshold(opts?.threshold ?? 180); }
  const { data, info } = await img.raw().toBuffer({ resolveWithObject:true }); // 1ch
  const rowBytes = Math.ceil(info.width/8);
  const total = rowBytes * info.height;

  const chunks:string[]=[];
  for (let y=0; y<info.height; y++){
    const bits = new Uint8Array(info.width);
    for (let x=0; x<info.width; x++){
      const pix = data[y*info.width + x];
      bits[x] = pix < 128 ? 1 : 0;
    }
    chunks.push(rleHexRow(bits));
  }
  const body = chunks.join("");
  return { zpl:`^GFB,${total},${total},${rowBytes},${body}`, width:info.width, height:info.height, rowBytes };
}
