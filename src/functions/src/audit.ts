import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const onLoginAudit = functions.firestore
  .document("auth_audit/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data(); const db = admin.firestore();
    const since = new Date(Date.now()-2*60*1000);
    const qs = await db.collection("auth_audit")
      .where("uid","==", r.uid).where("at",">=", since).get();

    let diffDevice=false, diffIp=false;
    qs.docs.forEach(d=>{
      const x=d.data() as any;
      if (x.id===snap.id) return;
      if (x.device && x.device!==r.device) diffDevice=true;
      if (x.ip && r.ip && x.ip!==r.ip) diffIp=true;
    });
    if (diffDevice || diffIp){
      await db.collection("security_alerts").add({
        uid:r.uid, at: admin.firestore.FieldValue.serverTimestamp(),
        kind: diffDevice&&diffIp ? "multi-device+ip" : diffDevice ? "multi-device" : "ip-switch",
        detail: { now:{device:r.device,ip:r.ip}, recent: qs.docs.slice(0,3).map(d=>({device:(d.data() as any).device, ip:(d.data() as any).ip})) }
      });
      // (opsiyonel) FCM bildirimi buraya
    }
  });
