
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const checklistDailySummary = functions.pubsub
  .schedule("55 17 * * 1-5") // her iş günü 17:55'te
  .timeZone("Europe/Istanbul")
  .onRun(async ()=>{
    const day = new Date().toISOString().slice(0,10);
    const logs = await db.collection("checklist_logs").where("day","==",day).get();
    const doneForks = new Set<string>();
    logs.forEach(l=> doneForks.add((l.data() as any).forkId));
    const forks = await db.collection("forklifts").get();
    const missing = forks.docs.filter(f=> !doneForks.has(f.id));
    const summary = {
      day,
      total: forks.size,
      completed: doneForks.size,
      missing: missing.map(f=>f.id),
      ts: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection("daily_reports").doc(`checklist_${day}`).set(summary);
    console.log("Checklist daily summary:", summary);
  });

      