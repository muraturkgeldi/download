import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
  admin.initializeApp();
}
const db = admin.firestore();

/** EOD manifest finalize — idempotent; 409 yerine already:true döner */
export const finalizeManifest = functions.https.onCall(async (data, ctx) => {
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated", "login");
  const { manifestId, expectedVersion } = data || {};
  if (!manifestId) throw new functions.https.HttpsError("invalid-argument", "manifestId");

  const ref = db.collection("manifests").doc(String(manifestId));
  const res = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new functions.https.HttpsError("not-found", "manifest");
    const r: any = snap.data();

    // idempotency
    if (r.state === "finalized") {
      return { ok: true, already: true, version: r.version || 0, at: r.finalizedAt };
    }

    // İyimser eşleme (ETag/versiyon)
    if (expectedVersion != null && (r.version || 0) !== Number(expectedVersion)) {
      // 409 muadili
      throw new functions.https.HttpsError("aborted", "version-conflict");
    }

    const nextVer = (r.version || 0) + 1;
    tx.update(ref, {
      state: "finalized",
      version: nextVer,
      finalizedAt: admin.firestore.FieldValue.serverTimestamp(),
      finalizedBy: ctx.auth.uid,
    });
    return { ok: true, version: nextVer, already: false };
  });

  return res;
});
