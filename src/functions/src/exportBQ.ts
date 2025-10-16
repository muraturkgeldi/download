import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { Storage } from "@google-cloud/storage";
import { BigQuery } from "@google-cloud/bigquery";

if (!admin.apps.length) {
    admin.initializeApp();
}

const storage = new Storage(); 
const bq = new BigQuery();
const BUCKET="wms-exports"; // GCS bucket'ınızı buraya girin
const DATASET="wms";       // BigQuery dataset'inizi buraya girin
const TABLE="telemetry_flags"; // BigQuery tablonuzu buraya girin

export const exportTelemetryDaily = functions.pubsub.schedule("every day 01:00").onRun(async ()=>{
  const db = admin.firestore();
  const since = Date.now() - 24*3600e3;
  const qs = await db.collection("telemetry_flags").where("ts", ">=", new Date(since)).get();
  if (qs.empty) return null;

  const lines = qs.docs.map(d=> {
    const data = d.data();
    // Timestamp'i BQ için uygun formata getir
    if(data.ts?.toDate) {
      data.ts = data.ts.toDate().toISOString();
    }
    return JSON.stringify({ id:d.id, ...data });
  }).join("\n");

  const fname = `telemetry/flags_${new Date().toISOString().slice(0,10)}.jsonl`;
  
  try {
    await storage.bucket(BUCKET).file(fname).save(lines, { contentType:"application/x-ndjson" });
    
    // BigQuery load
    await bq.dataset(DATASET).table(TABLE).load(`gs://${BUCKET}/${fname}`, { 
      sourceFormat:"NEWLINE_DELIMITED_JSON", 
      autodetect:true, 
      writeDisposition:"WRITE_APPEND" 
    });
    console.log(`Successfully exported ${qs.size} records to BQ.`);
  } catch (error) {
    console.error("Error exporting to BQ:", error);
    // Hata durumunda bildirim gönderebilirsiniz (opsiyonel)
  }

  return null;
});
