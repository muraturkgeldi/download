
type LabelCtx = {
  argox: { host:string; port:number; lang:"PPLB"|"PPLA"|"ZPL"|"TSPL" }; // org_settings’ten oku
};

type ShipHdr = {
  id:string; mode:"INTERNAL"|"CONTAINER"|"COURIER";
  agreement?: "PARCEL"|"FCL";
  consignee: { name:string; phone?:string; };
  invoiceNo?: string;
  parcelCount: number;
  carrierName?: string; // COURIER bilgi
  containerNo?: string;
  sealNo?: string;
  note?: string;
};

type Pkg = { id:string; pieceIndex:number; totalPieces:number; mainSku?:string; mainQty?:number };

// Taşıyıcıya özel kurallar
export const carrierRules: Record<string, { labelTpl: string; barcodePrefix: string; requireManifest: boolean }> = {
  "INHOUSE": { labelTpl:"tpl_inhouse.zpl", barcodePrefix:"YZW", requireManifest:true },
  "KARGO":   { labelTpl:"tpl_kargo.zpl", barcodePrefix:"KGX", requireManifest:false },
  "THIRDPARTY": { labelTpl:"tpl_third.zpl", barcodePrefix:"3PL", requireManifest:true }
};

function esc(s:string){ return String(s||"").replace(/"/g,"'"); }
function gs1(payload:{gtin?:string; lot?:string; serial?:string}) {
  // Basit GS1 örneği: (01)GTIN (10)LOT (21)SERIAL — yoksa JSON
  const { gtin, lot, serial } = payload||{};
  if (gtin || lot || serial) return `\u001D01${gtin||""}\u001D10${lot||""}\u001D21${serial||""}`;
  return JSON.stringify(payload||{});
}

/** PPLB/ZPL çıktı üret (Argox için önerilen) */
function zpl(lines:string[]){
  return ["^XA","^PW600","^CI28","^LH20,20","^CF0,28",...lines,"^PQ1","^XZ"].join("\n");
}

/** TSPL alternatif (gerekirse profilde lang: "TSPL") */
function tspl(lines:string[]){
  return ["SIZE 100 mm, 50 mm","GAP 3 mm,0","DENSITY 8","DIRECTION 1","CLS",...lines,"PRINT 1"].join("\n");
}

export function buildLabel(ctx:LabelCtx, hdr:ShipHdr, pkg:Pkg, payload:any){
  const isTS = ctx.argox.lang==="TSPL";
  const P = (s:string)=> isTS ? s : s; // aynı içerik, dil farklı
  if (hdr.mode==="INTERNAL"){
    // Kendi nakliyemiz: Fatura no, alıcı adı, SKU/qty ve GS1/QR
    const content = gs1(payload); // {gtin, lot, serial} ya da JSON
    if (isTS){
      return tspl([
        `TEXT 40,30,"4",0,1,1,"INTERNAL ${esc(hdr.invoiceNo||hdr.id)}"`,
        `TEXT 40,70,"3",0,1,1,"${esc(hdr.consignee.name)}"`,
        pkg.mainSku? `TEXT 40,110,"3",0,1,1,"${esc(pkg.mainSku)} x ${pkg.mainQty||""}"` : "",
        `QRCODE 40,160,L,5,A,0,"${esc(content)}"`,
        `TEXT 460,30,"3",0,1,1,"${pkg.pieceIndex}/${pkg.totalPieces}"`
      ].filter(Boolean));
    }
    return zpl([
      `^FO20,20^FDINTERNAL ${esc(hdr.invoiceNo||hdr.id)}^FS`,
      `^FO20,60^FD${esc(hdr.consignee.name)}^FS`,
      pkg.mainSku? `^FO20,100^FD${esc(pkg.mainSku)} x ${pkg.mainQty||""}^FS` : "",
      `^FO20,150^BQN,2,6^FDQA,${esc(content)}^FS`,
      `^FO460,20^FD${pkg.pieceIndex}/${pkg.totalPieces}^FS`
    ].filter(Boolean));
  }

  if (hdr.mode==="CONTAINER"){
    // Anlaşmalı taşımacı: Parsiyel (PARCEL) veya komple (FCL)
    const title = hdr.agreement==="FCL" ? "CONTAINER (FCL)" : "CONTAINER (PARCEL)";
    const payloadStr = JSON.stringify({ sh:hdr.id, piece:pkg.pieceIndex, total:pkg.totalPieces });
    const cno = hdr as any;
    if (isTS){
      return tspl([
        `TEXT 40,30,"4",0,1,1,"${title}"`,
        `TEXT 40,70,"3",0,1,1,"${esc(hdr.consignee.name)}"`,
        `TEXT 40,110,"3",0,1,1,"INV:${esc(hdr.invoiceNo||"-")}"`,
        cno.containerNo ? `TEXT 40,150,"3",0,1,1,"CNT:${esc(cno.containerNo)}"` : "",
        cno.sealNo      ? `TEXT 40,190,"3",0,1,1,"SEAL:${esc(cno.sealNo)}"`     : "",
        `QRCODE 40,230,L,5,A,0,"${esc(payloadStr)}"`,
        `TEXT 460,30,"3",0,1,1,"${pkg.pieceIndex}/${pkg.totalPieces}"`
      ].filter(Boolean));
    }
    return zpl([
      `^FO20,20^FD${title}^FS`,
      `^FO20,60^FD${esc(hdr.consignee.name)}^FS`,
      `^FO20,100^FDINV:${esc(hdr.invoiceNo||"-")}^FS`,
      cno.containerNo ? `^FO20,140^FDCNT:${esc(cno.containerNo)}^FS` : "",
      cno.sealNo      ? `^FO20,180^FDSEAL:${esc(cno.sealNo)}^FS`     : "",
      `^FO20,230^BQN,2,6^FDQA,${esc(payloadStr)}^FS`,
      `^FO460,20^FD${pkg.pieceIndex}/${pkg.totalPieces}^FS`
    ].filter(Boolean));
  }

  // COURIER: Kargo şirketi kendi barkodunu yapıştırıyor → Sadece alıcı adı + parça sayısı (1/2, 2/2 …)
  if (isTS){
    return tspl([
      `TEXT 40,40,"7",0,1,1,"${esc(hdr.consignee.name)}"`,
      `TEXT 40,100,"4",0,1,1,"${pkg.pieceIndex}/${pkg.totalPieces}"`,
      hdr.carrierName ? `TEXT 40,160,"3",0,1,1,"${esc(hdr.carrierName)}"` : ""
    ].filter(Boolean));
  }
  return zpl([
    `^CF0,36`,
    `^FO20,30^FD${esc(hdr.consignee.name)}^FS`,
    `^FO20,80^FD${pkg.pieceIndex}/${pkg.totalPieces}^FS`,
    hdr.carrierName ? `^FO20,130^FD${esc(hdr.carrierName)}^FS` : ""
  ].filter(Boolean));
}

export function buildCourierBig(
  hdr:{consignee:{name:string; phone?:string}; parcelCount:number; note?:string},
  piece:{pieceIndex:number; totalPieces:number},
  lang:"PPLB"|"PPLA"|"TSPL",
  opts?:{ bold?: boolean }
){
  const name = (hdr.consignee?.name||"").toUpperCase();
  const bold = !!opts?.bold;

  if (lang==="TSPL"){
    const lines:string[] = [
        "SIZE 100 mm, 70 mm","GAP 3 mm,0","DENSITY 10","DIRECTION 1","CLS",
    ];
    if (bold) {
        lines.push(`TEXT 39,40,"7",0,1,1,"${name}"`);
        lines.push(`TEXT 40,40,"7",0,1,1,"${name}"`);
        lines.push(`TEXT 41,40,"7",0,1,1,"${name}"`);
        lines.push(`TEXT 39,130,"7",0,1,1,"${piece.pieceIndex}/${piece.totalPieces}"`);
        lines.push(`TEXT 40,130,"7",0,1,1,"${piece.pieceIndex}/${piece.totalPieces}"`);
        lines.push(`TEXT 41,130,"7",0,1,1,"${piece.pieceIndex}/${piece.totalPieces}"`);
    } else {
        lines.push(`TEXT 40,40,"7",0,1,1,"${name}"`);
        lines.push(`TEXT 40,130,"7",0,1,1,"${piece.pieceIndex}/${piece.totalPieces}"`);
    }

    if (hdr.consignee?.phone) lines.push(`TEXT 40,260,"4",0,1,1,"TEL: ${hdr.consignee.phone}"`);
    if (hdr.note)              lines.push(`TEXT 40,300,"3",0,1,1,"${hdr.note.toUpperCase().slice(0,40)}"`);
    lines.push("PRINT 1");
    return lines.join("\n");
  }

  // PPLB/ZPL — bold için ^FW yok; pseudo-bold: aynı yazıyı 2px ofsetle iki kez bas.
  const nameCmd = bold
    ? `^FO18,40^CF0,60^FD${name}^FS\n^FO20,40^CF0,60^FD${name}^FS`
    : `^FO20,40^CF0,60^FD${name}^FS`;
  const pieceStr = `${piece.pieceIndex}/${piece.totalPieces}`;
  const pieceCmd = bold
    ? `^FO18,130^CF0,100^FD${pieceStr}^FS\n^FO20,130^CF0,100^FD${pieceStr}^FS`
    : `^FO20,130^CF0,100^FD${pieceStr}^FS`;

  const phone = hdr.consignee?.phone ? `TEL: ${hdr.consignee.phone}` : "";
  const note  = hdr.note ? hdr.note.toUpperCase().slice(0,40) : "";

  return [
    "^XA","^PW600","^CI28","^LH20,20",
    nameCmd,
    pieceCmd,
    phone ? `^FO20,240^CF0,28^FD${phone}^FS` : "",
    note  ? `^FO20,280^CF0,24^FD${note}^FS` : "",
    "^PQ1","^XZ"
  ].join("\n");
}
