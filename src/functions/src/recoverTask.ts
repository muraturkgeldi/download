
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const watchTasks = functions.pubsub.schedule("every 2 minutes").onRun(async ()=>{
  const now = Date.now();
  const tasksSnap = await db.collection("dispatch").where("status","==","assigned").get();

  for(const t of tasksSnap.docs){
    const r = t.data();
    const assignedAt = r.assignedAt?.toDate?.().getTime() || 0;
    if(now - assignedAt > 15*60*1000){ // 15 dakika geçti
      // görev alınmamış → yeniden atama
      await db.collection("tasks").doc(r.taskId).set({ reassign:true }, { merge:true });
      await t.ref.set({ status:"timeout" }, { merge:true });
    }
  }
});
