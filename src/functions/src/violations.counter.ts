
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const onViolationInc = functions.firestore
  .document("violations/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data();
    const key = `${r.forkId}__${new Date().toISOString().slice(0,10)}`; // günlük anahtar
    const ref = db.collection("violation_counters").doc(key);
    await db.runTransaction(async tx=>{
      const s = await tx.get(ref);
      const cur = s.exists ? (s.data() as any) : { forkId:r.forkId, day:key.slice( key.indexOf("__")+2 ), count:0 };
      tx.set(ref, { ...cur, count: (cur.count||0)+1, lastAt: admin.firestore.FieldValue.serverTimestamp() }, { merge:true });
    });
  });
