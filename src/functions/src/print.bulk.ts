import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();


export const bulkPrintManifest = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { manifestId, printerId } = data||{};
  if (!manifestId || !printerId) throw new functions.https.HttpsError("invalid-argument","args");

  const man = await db.collection("manifests").doc(String(manifestId)).get();
  if(!man.exists) throw new functions.https.HttpsError("not-found","manifest");
  const lines:any[] = (man.data() as any).lines||[];

  const batch = db.batch();
  lines.forEach((ln,i)=>{
    const jobRef = db.collection("print_jobs").doc(`${manifestId}_${i}`);
    batch.set(jobRef, {
      status:"queued",
      printerId,
      manifestId,
      payload:{ sku: ln.sku, qty: ln.qty, barcode: ln.barcode },
      try:0,
      at: admin.firestore.FieldValue.serverTimestamp()
    }, { merge:true });
  });
  await batch.commit();
  return { ok:true, count: lines.length };
});
