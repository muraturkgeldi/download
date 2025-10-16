
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const saveTrainingProgress = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { scenarioId, idx, done, at } = data||{};
  if (!scenarioId) throw new functions.https.HttpsError("invalid-argument", "scenarioId is required");
  const ref = db.collection("user_training").doc(ctx.auth.uid).collection("runs").doc(String(scenarioId));
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref);
    const cur = s.exists ? s.data() as any : { idx:0, done:false, at };
    const next = { idx: Math.max(cur.idx||0, idx), done: cur.done || !!done, at };
    tx.set(ref, next, { merge:true });
  });
  return { ok:true };
});

export const awardBadge = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { badgeId, at } = data||{};
  if (!badgeId) throw new functions.https.HttpsError("invalid-argument", "badgeId is required");
  const ref = db.collection("badges").doc(ctx.auth.uid);
  await ref.set({ [badgeId]: { at } }, { merge:true }); // idempotent
  return { ok:true };
});
