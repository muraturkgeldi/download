import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const startStep = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { woId } = data||{};
  const ref = db.collection("work_orders").doc(String(woId));
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","WO yok");
    const r:any = s.data(); if (r.status==="done") return;
    tx.update(ref, { status:"in_progress", startedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { ok:true };
});

/** stepComplete: stepIndex üretildi → stok hareketleri */
export const completeStep = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { woId, goodQty, scrapQty=0 } = data||{};
  const ref = db.collection("work_orders").doc(String(woId));

  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","WO yok");
    const r:any = s.data(); const i = Number(r.currentIndex||0);
    if (!r.steps?.[i]) throw new functions.https.HttpsError("failed-precondition","Geçersiz adım");

    const st = r.steps[i];
    const at = admin.firestore.FieldValue.serverTimestamp();
    const logId = `${woId}_S${st.id}_${Date.now()}`;

    // INPUT tüket (ISSUE) — varsa
    if (st.inputSku) {
      const fromKey = `${st.inputSku}__WIP`;
      const invRef = db.collection("inventory").doc(fromKey);
      const inv = await tx.get(invRef); const cur = inv.exists ? (inv.data() as any).qtyBase||0 : 0;
      tx.set(invRef, { sku: st.inputSku, loc:"WIP", qtyBase: cur - Math.abs(goodQty), updatedAt: at }, { merge:true });
      tx.set(db.collection("stock_ledger").doc(logId+"_ISSUE"), { at, source:"WO", kind:"ISSUE", sku:st.inputSku, fromLoc:"WIP", qty:goodQty });
    }

    // OUTPUT üret (RCV) — YM/M lokasyonuna
    const outLoc = (i < r.steps.length-1) ? "WIP" : "FG";
    const toKey = `${st.outputSku}__${outLoc}`;
    const invRef2 = db.collection("inventory").doc(toKey);
    const inv2 = await tx.get(invRef2); const cur2 = inv2.exists ? (inv2.data() as any).qtyBase||0 : 0;
    tx.set(invRef2, { sku: st.outputSku, loc: outLoc, qtyBase: cur2 + Math.abs(goodQty), updatedAt: at }, { merge:true });
    tx.set(db.collection("stock_ledger").doc(logId+"_RCV"), { at, source:"WO", kind:"RCV", sku:st.outputSku, toLoc:outLoc, qty:goodQty });

    // Hurda kaydı (opsiyonel)
    if (scrapQty>0){
      const scrapKey = `${st.inputSku||st.outputSku}__SCRAP`;
      const invRef3 = db.collection("inventory").doc(scrapKey);
      const inv3 = await tx.get(invRef3); const cur3 = inv3.exists ? (inv3.data() as any).qtyBase||0 : 0;
      tx.set(invRef3, { sku: st.inputSku||st.outputSku, loc:"SCRAP", qtyBase: cur3 + scrapQty, updatedAt: at }, { merge:true });
      tx.set(db.collection("stock_ledger").doc(logId+"_SCRAP"), { at, source:"WO", kind:"RCV", sku:st.inputSku||st.outputSku, toLoc:"SCRAP", qty:scrapQty, note:"SCRAP" });
    }

    // Adım ilerlet
    const next = i + 1;
    const done = next >= r.steps.length;
    tx.update(ref, {
      currentIndex: done ? i : next,
      status: done ? "done" : "in_progress",
      finishedAt: done ? at : admin.firestore.FieldValue.delete(),
      progressQty: (r.progressQty||0)+goodQty
    });
  });

  return { ok:true };
});
