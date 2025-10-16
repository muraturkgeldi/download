import { doc, getDoc, query, where, collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

// Basit ZPL: 100x150 mm (4x6"), DPI 203
export function zplShipment(id:string, lines:{sku:string;qty:number;from?:string;to?:string}[]){
  const hdr = `^XA^FWN^CI28^CF0,32
^FO40,40^FDSEVKIYAT ETIKETI^FS
^CF0,24
^FO40,90^FDShipment: ${id}^FS
^FO40,130^FDDate: ${new Date().toLocaleString()}^FS
^FO460,40^BQN,2,6^FDQA,SHIP:${id}^FS
^FO40,170^GB720,2,2^FS`;
  const rows = lines.slice(0,12).map((l,i)=>(
    `^CF0,22^FO40,${200+i*45}^FDSKU:^FS^CF0,26^FO120,${200+i*45}^FD${l.sku}^FS`+
    `^CF0,22^FO420,${200+i*45}^FDQTY:^FS^CF0,26^FO490,${200+i*45}^FD${l.qty}^FS`
  )).join("\n");
  return `${hdr}\n${rows}\n^XZ`;
}

export function zplPackage(id:string, kitSku:string, qty:number, comps:{sku:string;qty:number}[]){
  const hdr = `^XA^FWN^CI28^CF0,32
^FO40,40^FDPACKETIKETI^FS
^CF0,26
^FO40,90^FDPKG:${id}^FS
^FO40,130^FDKIT:${kitSku}  QTY:${qty}^FS
^FO460,40^BQN,2,6^FDQA,PKG:${id}^FS
^FO40,170^GB720,2,2^FS`;
  const rows = comps.slice(0,12).map((c,i)=>(
    `^CF0,22^FO40,${200+i*45}^FD${c.sku}^FS^CF0,26^FO420,${200+i*45}^FDx${c.qty}^FS`
  )).join("\n");
  return `${hdr}\n${rows}\n^XZ`;
}

// Basic ESC/POS for 80mm thermal printers
export function escposShipmentLabel(d: { code: string, customer?: string, date: string, qrPayload: string }) {
  const ESC = "\x1B";
  const GS = "\x1D";
  const NUL = "\x00";

  let out = "";
  out += ESC + "@"; // Initialize
  out += ESC + "a" + "\x01"; // Align center
  out += ESC + "!" + "\x38"; // Double height, double width, bold
  out += "SEVKIYAT\n";
  out += ESC + "!" + "\x00"; // Normal text
  out += ESC + "a" + "\x00"; // Align left
  out += `\nShipment: ${d.code}\n`;
  out += `Musteri: ${d.customer || "-"}\n`;
  out += `Tarih: ${d.date}\n`;
  out += "--------------------------------\n";

  // QR Code
  const qr = d.qrPayload;
  const store = NUL + qr;
  out += GS + "(k" + String.fromCharCode(store.length + 3) + "\x00\x31\x50\x30" + qr;
  out += GS + "(k\x03\x00\x31\x45\x30"; // Model
  out += GS + "(k\x03\x00\x31\x51\x30"; // Print QR

  out += "\n\n\n\n" + ESC + "d" + "\x04"; // Feed 4 lines
  out += GS + "V" + "\x42" + "\x00"; // Cut paper

  return out;
}

/** Şablon varsa onunla; yoksa default zplPackage ile üret */
export async function zplPackageFromTemplate(pkgId:string){
  // veriyi topla
  const p = await getDoc(doc(db,"packages", pkgId));
  if (!p.exists()) throw new Error("package not found");
  const lines = await getDocs(query(collection(db,"package_lines"), where("packageId","==", pkgId)));
  const items = lines.docs.map(d=>d.data() as any);
  const total = items.reduce((a,c)=>a+Number(c.qty||0),0);

  // template bul
  const tRef = await getDoc(doc(db,"zpl_templates","default_package"));
  let tpl = tRef.exists() ? (tRef.data() as any).body : null;

  const ctx = {
    ID: pkgId,
    SKU: items[0]?.sku || "",
    QTY: total,
    FROM: (p.data() as any).fromLoc || "",
    TO: (p.data() as any).toLoc || ""
  };

  if (tpl){
    let out = tpl;
    Object.keys(ctx).forEach(k=>{ out = out.replaceAll(`{${k}}`, String((ctx as any)[k])); });
    return out;
  }else{
    // fallback eski fonksiyon
    return zplPackage(pkgId, (p.data() as any).kitSku || "KIT", total, items.map((i:any)=>({sku:i.sku, qty:i.qty})));
  }
}

export function tsplQR(x:number,y:number, payload:string){
  // TSPL: QRCODE x,y,ECC,"UTF-8", cell, model, "data"
  return `QRCODE ${x},${y},H,6,A,0,"${payload.replace(/"/g,'""')}"\n`;
}

export function zplQR(x:number,y:number, payload:string){
  return `
^FO${x},${y}
^BQN,2,6
^FDLA,${payload.replace(/\^/g," ")}^FS
`.trim();
}

export function addTrackingQR(raw:string, lang:"TSPL"|"ZPL", url:string){
  if (lang==="TSPL") return raw + "\n" + tsplQR(50,220,url) + "PRINT 1,1\n";
  // For ZPL, we need to end the previous label and start a new one for the QR, or carefully inject it.
  // Simple append for now might not work if ^XZ is already there. Let's assume raw is just the content.
  const cleanRaw = raw.replace(/\^XZ/g, "");
  return cleanRaw + "\n" + zplQR(50,220,url) + "\n^XZ\n";
}
