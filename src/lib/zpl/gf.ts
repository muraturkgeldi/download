import sharp from "sharp";

/** PNG/JPG → ZPL ^GF (ASCII-Hex) — siyah-beyaz, dither opsiyonlu */
export async function imageToGF(
  buf:Buffer,
  opts?:{ width?:number; height?:number; threshold?:number; dither?:boolean }
){
  const w = opts?.width, h = opts?.height;
  let img = sharp(buf).resize({ width:w, height:h, fit:"inside", withoutEnlargement:true }).greyscale();
  if (opts?.dither){ img = img.threshold(opts.threshold ?? 128, { dither: true }); }
  else { img = img.threshold(opts?.threshold ?? 180); }

  const { data, info } = await img.raw().toBuffer({ resolveWithObject:true }); // 1 channel
  const rowBytes = Math.ceil(info.width / 8);
  const totalBytes = rowBytes * info.height;

  const hexRows:string[]=[];
  for (let y=0; y<info.height; y++){
    let row = "";
    for (let x=0; x<rowBytes; x++){
      let byte = 0;
      for (let b=0; b<8; b++){
        const xx = x*8 + b;
        const idx = y*info.width + xx;
        const pix = xx<info.width ? data[idx] : 255;
        const bit = pix < 128 ? 1 : 0; // 1=black
        byte |= (bit << (7-b));
      }
      row += byte.toString(16).padStart(2, "0").toUpperCase();
    }
    hexRows.push(row);
  }

  const zpl = `^GFA,${totalBytes},${totalBytes},${rowBytes},${hexRows.join("")}`;
  return {
    zpl,                      // ^GF komutu
    width: info.width,        // piksel
    height: info.height,      // piksel
    rowBytes,                 // satır başına byte
    bytes: totalBytes
  };
}
