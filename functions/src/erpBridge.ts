import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import fetch from "node-fetch";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();

const ERP_URL = process.env.ERP_URL!;            // örn: https://erp.local/api/import/manifest
const ERP_TOKEN = process.env.ERP_TOKEN!;        // Bearer token

export const pushManifestToERP = functions.firestore
  .document("manifests/{id}")
  .onWrite(async (change, ctx) => {
    const after = change.after.exists ? (change.after.data() as any) : null;
    if (!after || after.state !== "finalized") return;

    const payload = {
      manifestId: ctx.params.id,
      carrier: after.carrier,
      createdAt: after.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      lines: after.lines?.map((x:any)=>({
        idx: x.idx, sku: x.sku, qty: x.qty, barcode: x.barcode, weight: x.weight||0
      })) || []
    };

    // idempotency key (manifestId)
    const key = `erp_${ctx.params.id}`;
    const logRef = db.collection("erp_logs").doc(key);
    const logSnap = await logRef.get();
    if (logSnap.exists && logSnap.data()?.ok) return; // daha önce başarılı

    try{
      const r = await fetch(ERP_URL, {
        method: "POST",
        headers: { "Content-Type":"application/json", "Authorization":`Bearer ${ERP_TOKEN}` },
        body: JSON.stringify(payload)
      });
      const ok = r.ok;
      await logRef.set({ ok, status:r.status, at: admin.firestore.FieldValue.serverTimestamp() }, { merge:true });
      if (!ok) throw new Error(`ERP bad: ${r.status}`);
    }catch(e:any){
      // retry için kuyruk
      await db.collection("erp_retry").doc(key).set({ payload, tries: admin.firestore.FieldValue.increment(1), last: admin.firestore.FieldValue.serverTimestamp() }, { merge:true });
      throw e;
    }
  });

// Saatlik retry
export const retryERP = functions.pubsub.schedule("every 60 minutes").onRun(async ()=>{
  const qs = await db.collection("erp_retry").get();
  for (const d of qs.docs){
    const { payload, tries } = d.data() as any;
    if ((tries||0) > 6) continue; // vazgeç
    try{
      const r = await fetch(ERP_URL, {
        method: "POST",
        headers: { "Content-Type":"application/json", "Authorization":`Bearer ${ERP_TOKEN}` },
        body: JSON.stringify(payload)
      });
      if (r.ok){ await d.ref.delete(); await db.collection("erp_logs").doc(`erp_${payload.manifestId}`).set({ ok:true, status:r.status, at: admin.firestore.FieldValue.serverTimestamp() }); }
    }catch{/* sessiz geç */}
  }
});
