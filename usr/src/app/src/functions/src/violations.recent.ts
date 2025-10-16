
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

// admin.initializeApp() zaten src/functions/src/index.ts içinde çağrılıyorsa tekrar etmeyin
const db = admin.firestore();

/** Aynı forklift için son 60 dk'da >=2 ihlal olursa eğitim turu bayrağını aç. */
export const onViolationRecent = functions.firestore
  .document("violations/{id}")
  .onCreate(async (snap) => {
    const r: any = snap.data();
    if (!r?.forkId) return;
    const since = admin.firestore.Timestamp.fromDate(new Date(Date.now() - 60 * 60 * 1000));
    const qs = await db
      .collection("violations")
      .where("forkId", "==", r.forkId)
      .where("at", ">=", since)
      .get();
    if (qs.size >= 2) {
      await db.collection("training_flags").doc(r.forkId).set(
        { required: true, reason: "repeat_violation_60m", since: admin.firestore.FieldValue.serverTimestamp() },
        { merge: true }
      );
      await db.collection("forklifts").doc(r.forkId).set({ needsTraining: true }, { merge: true });
      console.log(`[training] flagged ${r.forkId} (violations last 60m: ${qs.size})`);
    }
  });
