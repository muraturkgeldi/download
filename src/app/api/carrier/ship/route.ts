import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { composeLabel } from "@/lib/label/compose";

export async function POST(req:Request){
  const { shipmentId, carrier="ups" } = await req.json();
  const sref = doc(db,"shipments", shipmentId); const s = await getDoc(sref);
  if (!s.exists()) return NextResponse.json({ok:false,error:"shipment"}, {status:404});
  const ship:any = s.data();

  // 1) Carrier API – mock/placeholder
  const trackNo = `${carrier.toUpperCase()}${Date.now().toString().slice(-8)}`;
  // 2) Label: mevcut label composer'ı kullan
  const ctx = {
    SHIP_ID: shipmentId, TRACK: trackNo, FROM_NAME: ship.fromName, TO_NAME: ship.toName,
    TO_ADDR1: ship.toAddr1, TO_POSTAL: ship.toPostal, WEIGHT: String(ship.weight||"")
  };
  const templateId = `carrier:${carrier}_pkg`;
  const out = await composeLabel(templateId, ctx);

  // 3) Yazdırma kuyruğu
  const ip = ship.printerIp || process.env.DEFAULT_PRINTER_IP;
  if (ip) await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/print/queue`, { method:"POST", body: JSON.stringify({ ...out, printerIp: ip }) });

  // 4) shipment güncelle
  await updateDoc(sref, { carrier, trackNo, status:"shipped", shippedAt: new Date().toISOString() });
  return NextResponse.json({ ok:true, carrier, trackNo });
}
