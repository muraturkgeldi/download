
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const onViolationRecent = functions.firestore
  .document("violations/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data(); const db = admin.firestore();
    const since = admin.firestore.Timestamp.fromDate(new Date(Date.now() - 60*60*1000));
    const qs = await db.collection("violations")
      .where("forkId","==", r.forkId)
      .where("at",">=", since).get();
    if (qs.size >= 2){ // son 60dk içinde 2+ ihlal → eğitim aç
      await db.collection("training_flags").doc(r.forkId)
        .set({ required:true, since:new Date(), reason:"repeat_violation_60m" }, { merge:true });
      await db.collection("forklifts").doc(r.forkId)
        .set({ needsChecklist:false, needsTraining:true }, { merge:true });
    }
  });

      