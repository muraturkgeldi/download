
import { BigQuery } from "@google-cloud/bigquery";
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const bq = new BigQuery();

export const onViolation = functions.firestore
  .document("violations/{id}")
  .onCreate(async (snap)=>{
    const r:any=snap.data();
    await bq.dataset("wms_rt").table("violations").insert([{
      forkId: r.forkId, zone: r.zone, limit: r.limit, speed: r.speed,
      lat: r.lat, lng: r.lng, at: (r.at?.toDate?.()?.toISOString?.()||new Date().toISOString()),
      blocked: r.blocked || false,
    }], { ignoreUnknownValues:true, skipInvalidRows:true });
  });

      