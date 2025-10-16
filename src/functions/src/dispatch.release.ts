import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
const db = admin.firestore();

/** Her 5 dakikada bir park edilenleri kontrol et → süresi gelenleri aç. */
export const releaseQueuedOps = functions.pubsub
  .schedule("*/5 * * * *").timeZone("Europe/Istanbul")
  .onRun( async ()=>{
    const now = new Date();
    const qs = await db.collection("queued_ops")
      .where("releaseAt","<=", now).limit(200).get();
    const batch = db.batch();
    for (const d of qs.docs){
      const q:any = d.data();
      batch.update(db.collection("dispatch").doc(q.dispatchId), {
        status: admin.firestore.FieldValue.delete(),
        blocked: admin.firestore.FieldValue.delete(),
        releaseAt: admin.firestore.FieldValue.delete()
      });
      batch.delete(d.ref);
    }
    if (!qs.empty) await batch.commit();
    console.log(`releaseQueuedOps: ${qs.size} kayıt açıldı`);
    return null;
  });
