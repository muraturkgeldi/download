import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const requeueManifestPrints = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { manifestId } = data||{};
  if(!manifestId) throw new functions.https.HttpsError("invalid-argument","manifestId");
  const qs = await db.collection("print_jobs").where("manifestId","==",manifestId).get();
  const batch = db.batch();
  qs.docs.forEach(d=>{
    const r = d.data() as any;
    if (r.status==="failed" || r.status==="done") {
      batch.update(d.ref, { status:"queued", try:0, lastErr: admin.firestore.FieldValue.delete(), requeuedAt: admin.firestore.FieldValue.serverTimestamp() });
    }
  });
  await batch.commit();
  return { ok:true, count: qs.size };
});
