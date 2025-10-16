import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";

// basit sıra: org_settings/main -> seq.pallet
async function nextPalletId(){
  const ref = doc(db,"org_settings","main"); const s = await getDoc(ref);
  const cur:any = s.data()||{};
  const seq = Number(cur.seq?.pallet||0)+1;
  await setDoc(ref, { seq: { ...(cur.seq||{}), pallet: seq } }, { merge:true });
  return "PAL-" + String(seq).padStart(6,"0");
}

export async function POST(req:Request){
  const { asnId, supplier, sku, qty, lot, exp, printerIp } = await req.json();
  const palletId = await nextPalletId();

  // şablonu al
  const t = await getDoc(doc(db,"zpl_templates","asn_label"));
  if (!t.exists()) {
    // Fallback in case template doesn't exist.
    const fallbackZpl = `^XA^PW600^LH20,20^FO20,20^A0N,28,28^FDASN:${asnId}^FS^FO20,60^A0N,28,28^FDTedarikci:${supplier}^FS^FO20,100^A0N,28,28^FDSKU:${sku} QTY:${qty}^FS^FO20,140^A0N,28,28^FDLOT:${lot} EXP:${exp}^FS^FO20,190^BCN,80,Y,N,N^FD${palletId}^FS^XZ`;
    await fetch(process.env.NEXT_PUBLIC_BASE_URL + "/api/print/queue", {
        method:"POST",
        body: JSON.stringify({ type:"zpl", payload: fallbackZpl, printerIp })
    });
    await setDoc(doc(db,"pallets", palletId), { asnId, supplier, createdAt: new Date().toISOString(), status:"open" });
    return NextResponse.json({ ok:true, palletId });
  }
  let zpl = (t.data() as any).body as string;
  const ctx:any = { ASN_ID:asnId, SUPPLIER:supplier||"", SKU:sku||"", QTY:String(qty||""), LOT:lot||"", EXP:exp||"", PALLET_ID:palletId };
  for (const [k,v] of Object.entries(ctx)){ zpl = zpl.replaceAll(`{${k}}`, String(v)); }

  await fetch(process.env.NEXT_PUBLIC_BASE_URL + "/api/print/queue", {
    method:"POST",
    body: JSON.stringify({ type:"zpl", payload: zpl, printerIp })
  });

  // Palet kaydı (opsiyonel)
  await setDoc(doc(db,"pallets", palletId), { asnId, supplier, createdAt: new Date().toISOString(), status:"open" });

  return NextResponse.json({ ok:true, palletId });
}
