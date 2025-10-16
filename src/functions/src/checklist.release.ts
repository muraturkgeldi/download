
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

/**
 * Checklist tamamlanınca aynı forklift'e bağlı blocked görevleri serbest bırakır.
 */
export const onChecklistComplete = functions.firestore
  .document("checklist_logs/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data();
    if(!r?.forkId || !r.allOk) return;

    const qs = await db.collection("dispatch")
      .where("forklift","==",r.forkId)
      .where("blocked","==","checklist_required")
      .get();

    const batch = db.batch();
    qs.forEach(d=> batch.update(d.ref,{ blocked: admin.firestore.FieldValue.delete() }));
    await batch.commit();

    // forklift doc’unu temizle
    await db.collection("forklifts").doc(r.forkId).set({ needsChecklist:false },{ merge:true });

    console.log(`Checklist tamamlandı → ${qs.size} görev serbest bırakıldı.`);
  });

      