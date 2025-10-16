
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
const db = admin.firestore();

/**
 * Her akşam 17:55'te forklift raporu oluşturur.
 * Zaman dilimi: Europe/Istanbul
 */
export const generateDailyForkliftReport = functions.pubsub
  .schedule("55 17 * * 1-5") // Pazartesi–Cuma, 17:55
  .timeZone("Europe/Istanbul")
  .onRun(async () => {
    const today = new Date().toISOString().slice(0, 10);
    const forklifts = await db.collection("forklifts").get();
    const report = [];

    for (const doc of forklifts.docs) {
      const f = doc.data();
      report.push({
        id: doc.id,
        operator: f.operator || "Bilinmiyor",
        checklistDone: f.checkDone === today,
        routeDeviation: f.lastDeviation || 0,
        incidents: f.incidents || 0,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await db.collection("daily_reports").doc(today).set({ forklifts: report });
    console.log(`✅ ${report.length} forklift için günlük rapor oluşturuldu.`);
    return null;
  });
