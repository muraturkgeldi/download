
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const addPoints = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { delta, reason } = data||{};
  const uid = ctx.auth.uid;
  const ref = db.collection("user_scores").doc(uid);
  await db.runTransaction(async tx=>{
    const s=await tx.get(ref); const cur = s.exists? (s.data() as any): { score:0, level:1, combo:0 };
    let score = cur.score + Number(delta||0);
    let combo = reason==="step_ok" ? (cur.combo||0)+1 : 0;
    if (reason==="train_done") score += 50;
    if (combo>0 && combo%5===0) score += 25; // combo bonus
    const level = 1 + Math.floor(score/200);
    tx.set(ref, { score, level, combo, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge:true });
  });
  return { ok:true };
});

