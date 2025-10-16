
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const nightlyTrainingFlags = functions.pubsub.schedule("every 1 hours").onRun(async ()=>{
  const since = new Date(Date.now() - 24*3600e3);
  const qs = await db.collection("violation_counters").get();
  for (const d of qs.docs){
    const r:any = d.data(); if (!r.lastAt?.toDate || r.lastAt.toDate() < since) continue;
    if ((r.count||0) >= 3){ // son 24 saatte 3+ ihlal
      await db.collection("training_flags").doc(r.forkId).set({ forkId:r.forkId, required:true, at:new Date() }, { merge:true });
    }
  }
});
