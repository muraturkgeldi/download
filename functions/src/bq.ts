import { BigQuery } from "@google-cloud/bigquery";
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const bq = new BigQuery();

async function insertRows(table:string, rows:any[]){
  if(!rows.length) return;
  await bq.dataset("wms_rt").table(table).insert(rows, { raw:true, skipInvalidRows:true, ignoreUnknownValues:true });
}

export const onTelemetryWrite = functions.firestore
  .document("telemetry/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data();
    await insertRows("telemetry", [{
      forkId: r.forkId, x: r.x||0, y: r.y||0, ts: (r.ts?.toDate?.()?.toISOString?.()||new Date().toISOString())
    }]);
  });

export const onDispatchWrite = functions.firestore
  .document("dispatch/{id}")
  .onWrite(async (chg)=>{
    const after:any = chg.after.exists? chg.after.data():null;
    if(!after) return;
    await insertRows("dispatch", [{
      taskId: after.taskId, forklift: after.forklift||after.forkId||null,
      status: after.status, assignedAt: after.assignedAt?.toDate?.()?.toISOString?.()||null,
      doneAt: after.doneAt?.toDate?.()?.toISOString?.()||null
    }]);
  });
