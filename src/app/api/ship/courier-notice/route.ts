import { NextResponse } from "next/server";
export async function POST(req:Request){
  const { shipmentId, consigneeName, parcelCount, carrierName } = await req.json();
  // Burada istersen firmaya gönderilecek dosyayı/PDF’i üretip kaydet.
  // Şimdilik kayıt/log döndürelim:
  return NextResponse.json({ ok:true, notice: { shipmentId, consigneeName, text: `${consigneeName} ${parcelCount} parça (${carrierName||"KARGO"})` }});
}
