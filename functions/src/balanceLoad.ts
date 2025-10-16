
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const rebalanceForks = functions.pubsub.schedule("every 5 minutes").onRun(async ()=>{
  const forksSnap = await db.collection("forklifts").get();
  const forks = forksSnap.docs.map(d=>({ id:d.id, ...(d.data() as any) }));
  if (forks.length < 2) return;

  const avgLoad = forks.reduce((a,f)=>a+(f.load||0),0)/Math.max(forks.length,1);

  for (const f of forks){
    if (f.load > avgLoad*1.5){
      // fazla yüklü forklift → işin bir kısmını boş olana aktar
      const target = forks.find(x=>x.load < avgLoad*0.8 && x.status==="idle");
      if (!target || !f.currentTask) continue;
      
      await db.collection("reassign_queue").add({
        from: f.id,
        to: target.id,
        taskId: f.currentTask,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
  }
});
