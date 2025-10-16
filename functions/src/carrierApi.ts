import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import fetch from "node-fetch";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

const API = {
  MNG: { url: process.env.MNG_BASE!, key: process.env.MNG_KEY! },
  YURTICI: { url: process.env.YC_BASE!, key: process.env.YC_KEY! },
};

// idempotent doğrulama: shipmentId -> { ok, tracking, url }
export const verifyShipmentWithCarrier = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { carrier, shipmentId, barcode } = data||{};
  if (!carrier || !shipmentId) throw new functions.https.HttpsError("invalid-argument","carrier/shipmentId");

  const doc = db.collection("carrier_verifications").doc(`${carrier}_${shipmentId}`);
  const prev = await doc.get(); if (prev.exists) return prev.data();

  const cfg = (API as any)[carrier]; if (!cfg) throw new functions.https.HttpsError("failed-precondition","carrier unsupported");
  const r = await fetch(`${cfg.url}/validate`, {
    method:"POST",
    headers:{ "Content-Type":"application/json", "Authorization":`Bearer ${cfg.key}` },
    body: JSON.stringify({ shipmentId, barcode })
  }).catch(()=>null);

  const ok = !!(r && r.ok);
  
  if(!ok) {
    let code="NETWORK";
    if (r) { // r null değilse status koduna bakabiliriz
      code = r.status===401?"UNAUTHORIZED": r.status===404?"NOT_FOUND": r.status===429?"RATE_LIMIT":"UNKNOWN";
    }
    const res = { ok:false, code, at: admin.firestore.FieldValue.serverTimestamp() };
    await doc.set(res, { merge:true });
    return res;
  }
  
  const body:any = await r!.json();
  const tracking = body?.trackingNo || barcode || shipmentId;
  const url = carrier==="MNG" ? `https://www.mngkargo.com.tr/tr/yurtici-kargo-takip/${tracking}`
            : carrier==="YURTICI" ? `https://selfservis.yurticikargo.com/tr/online-services/shipments/details?code=${tracking}`
            : "";

  const res = { ok, tracking, url, at: admin.firestore.FieldValue.serverTimestamp() };
  await doc.set(res, { merge:true });
  return res;
});
