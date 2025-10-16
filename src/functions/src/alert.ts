
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import fetch from "node-fetch";

export async function sendNotification(msg:string){ 
    // This is a placeholder for a real notification service
    console.log("NOTIFICATION:", msg);
}

export async function sendSlack(text:string){
  const url = process.env.SLACK_WEBHOOK_URL; // Incoming Webhook
  if(!url){ functions.logger.warn("SLACK_WEBHOOK_URL missing"); return; }
  await fetch(url, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ text }) });
}

export function fmt(obj:any){ return "```" + JSON.stringify(obj,null,2) + "```"; }

export const pingMissingChecklists = functions.pubsub
  .schedule("0 18 * * 1-5")
  .timeZone("Europe/Istanbul")
  .onRun(async ()=>{
    const today = new Date().toISOString().slice(0,10);
    const forklifts = await admin.firestore().collection("forklifts").get();
    const missing = forklifts.docs.filter(d=>d.data().checkDone!==today);
    for (const doc of missing){
      await sendNotification(`🚨 ${doc.id} forkliftinin günlük kontrolü yapılmamış!`);
    }
    console.log(`Pinged ${missing.length} forklift(s) with missing checklist.`);
    return null;
  });
