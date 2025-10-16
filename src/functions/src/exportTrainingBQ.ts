
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { Storage } from "@google-cloud/storage";
import { BigQuery } from "@google-cloud/bigquery";

if (!admin.apps.length) {
    admin.initializeApp();
}

const storage = new Storage(); 
const bq = new BigQuery();
const BUCKET = process.env.GCS_BUCKET || "wms-exports"; // GCS bucket'ınızı buraya girin
const DS="wms"; 

async function dump(colPath:string, fname:string, table:string, since: number){
  const db = admin.firestore();
  const now = Date.now();
  const qs = await db.collectionGroup(colPath).get();
  const lines = qs.docs
    .filter(d=> (d.updateTime.toMillis?.()||now) >= since)
    .map(d=> JSON.stringify({ id:d.id, path:d.ref.path, ...(d.data() as any) }))
    .join("\n");
  
  if (!lines) return;

  await storage.bucket(BUCKET).file(fname).save(lines, { contentType:"application/x-ndjson" });
  await bq.dataset(DS).table(table).load(`gs://${BUCKET}/${fname}`, { sourceFormat:"NEWLINE_DELIMITED_JSON", autodetect:true, writeDisposition:"WRITE_APPEND" });
}

async function dumpRoot(colName: string, fname:string, table:string) {
    const db = admin.firestore();
    const qs = await db.collection(colName).get();
    if (qs.empty) return;

    const lines = qs.docs.map(d=> JSON.stringify({ uid:d.id, ...(d.data() as any) })).join("\n");
    await storage.bucket(BUCKET).file(fname).save(lines, { contentType:"application/json" });
    await bq.dataset(DS).table(table).load(`gs://${BUCKET}/${fname}`, { sourceFormat:"NEWLINE_DELIMITED_JSON", autodetect:true, writeDisposition:"WRITE_APPEND" });
}


export const exportTrainingDaily = functions.pubsub.schedule("every day 02:10").timeZone("Europe/Istanbul").onRun(async ()=>{
  const since = Date.now() - 24*3600e3;
  const daySuffix = new Date().toISOString().slice(0,10);

  await dump("runs", `training/runs_${daySuffix}.jsonl`, "training_runs", since);
  await dumpRoot("user_scores", `training/scores_${daySuffix}.jsonl`, "training_scores");
  await dumpRoot("badges", `training/badges_${daySuffix}.jsonl`, "training_badges");

  console.log("Training data export to BQ complete.");
});
