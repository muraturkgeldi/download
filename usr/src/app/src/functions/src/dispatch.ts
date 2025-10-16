
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

/** Forklift dispatch - yeni görev geldiğinde en uygun aracı seç */
export const onNewTask = functions.firestore
  .document("tasks/{id}")
  .onCreate(async (snap)=>{
    const task:any = snap.data();
    if (!task) return;
    
    // Check for holidays or leave
    const day = new Date().toISOString().slice(0, 10);
    const hol = await db.doc(`holidays/${day.slice(0, 4)}/${day}`).get();
    if (hol.exists) {
      await snap.ref.set({ blocked: "holiday" }, { merge: true });
      return;
    }
    if (task.assignee) {
        const q = await db.collection("leaves")
          .where("userId", "==", task.assignee)
          .where("status", "==", "approved")
          .where("start", "<=", day)
          .where("end", ">=", day)
          .get();
        if (!q.empty) {
          await snap.ref.set({ blocked: "assignee_on_leave" }, { merge: true });
          return;
        }
    }


    // Add x and y to task if they don't exist
    if (task.x === undefined || task.y === undefined) {
        // If there's a location, try to resolve its coordinates
        if (task.from) {
            const locSnap = await db.collection('loc_index').doc(task.from).get();
            if (locSnap.exists()) {
                const locData = locSnap.data();
                task.x = locData?.x || 0;
                task.y = locData?.y || 0;
            } else {
                 task.x = 0; // Default coordinates
                 task.y = 0;
            }
        } else {
            task.x = 0; // Default coordinates
            task.y = 0;
        }
    }


    const forks = (await db.collection("forklifts").get()).docs.map(d=>({ id:d.id, ...(d.data() as any) }));

    // Skor hesaplama: mesafe + yük + idle durumu
    const scored = forks.map(f=>{
      const dx = (f.x||0) - task.x, dy = (f.y||0) - task.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      const loadFactor = f.load || 0; // 0 boş, 1 dolu
      const busy = f.status==="idle"?1:0.2;
      const score = (1/(dist+1)) * busy * (1-loadFactor);
      return { ...f, score };
    }).sort((a,b)=> b.score - a.score);

    const best = scored[0];
    if (!best) return;

    // Görevi ata
    await db.collection("dispatch").doc(snap.id).set({
      taskId: snap.id,
      forklift: best.id,
      score: best.score,
      assignedAt: admin.firestore.FieldValue.serverTimestamp(),
      status: "assigned"
    });

    // Forklift'e gönder
    await db.collection("forklifts").doc(best.id).set({
      currentTask: snap.id,
      status: "enroute"
    }, { merge:true });
  });
