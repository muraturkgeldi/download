


import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as XLSX from "xlsx";
import PDFDocument = require("pdfkit");
import { getFunctions, httpsCallable } from "firebase-functions/v1";
import { BigQuery } from "@google-cloud/bigquery";
import { Storage } from "@google-cloud/storage";
import { withIdem } from "./idempotent";
import { rateLimit } from "./rate";
import { finalizeManifest } from "./manifest";
import { saveTrainingProgress, awardBadge } from "./training";
import { addPoints } from './gamify';
import { exportTrainingDaily } from './exportTrainingBQ';
import { onCollisionAlert } from './collisionPush';
import { notifyNext } from './lockQueueNotify';
import { pushManifestToERP, retryERP } from "./erpBridge";
import { requeueManifestPrints } from "./print.requeue";
import { verifyShipmentWithCarrier } from "./carrierApi";
import { bulkPrintManifest } from "./print.bulk";
import { onLoginAudit } from "./audit";
import { onWorkOrderComplete } from "./onWOComplete";
import { startStep, completeStep } from "./wo";
import { nightlyReslot } from "./reslotting.batch";
import { suggestSlots } from "./slotting";
import { onNewTask } from "./dispatch";
import { rebalanceForks } from "./balanceLoad";
import { watchTasks } from "./recoverTask";
import { onTelemetryWrite, onDispatchWrite } from "./bq";
import { onTelemetryIncident } from "./telemetry.incident";
import { assignRoute } from "./dispatchRoute";
import { onViolation } from "./bq.violations";
import { onViolationInc } from './violations.counter';
import { nightlyTrainingFlags } from './training.flag';
import { guardChecklistOnAssign } from './dispatch.guard';
import { onChecklistComplete } from "./checklist.release";
import { checklistDailySummary } from "./report.checklist";
import { onViolationRecent } from "./violations.recent";
import { generateDailyForkliftReport } from "./reporting.cron";
import { pingMissingChecklists } from "./alert";
import { materializeNextYearHolidays } from "./calendar.materialize";
import { releaseQueuedOps } from "./dispatch.release";


if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const bq = new BigQuery(); 
const gcs = new Storage();

function dayStr(d=new Date()){ return d.toISOString().slice(0,10); }


function requireRole(ctx: functions.https.CallableContext, roles: string[]) {
  const role = (ctx.auth?.token as any)?.role || "user";
  if (!roles.includes(role)) throw new functions.https.HttpsError("permission-denied","role");
}

/** A) Receiving → ledger(+) + putaway_tasks */
export const confirmReceiving = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { receivingId } = data||{};
  if (!receivingId) throw new functions.https.HttpsError("invalid-argument","receivingId");

  const recRef = db.collection("receivings").doc(receivingId);
  const lines = await db.collection("receiving_lines").where("receivingId","==",receivingId).get();
  if (lines.empty) throw new functions.https.HttpsError("failed-precondition","no lines");

  await db.runTransaction(async tx=>{
    const rec = await tx.get(recRef);
    if (!rec.exists) throw new functions.https.HttpsError("not-found","receiving");
    const now = admin.firestore.FieldValue.serverTimestamp();
    lines.docs.forEach(d=>{
      const L = d.data() as any;
      tx.set(db.collection("stock_ledger").doc(), {
        sku:L.sku, qty: Math.abs(Number(L.qty||0)), loc: L.rcvLoc||"RCV",
        source:"receiving", ref: rec.id, at: now, by: context.auth!.uid
      });
      tx.set(db.collection("putaway_tasks").doc(), {
        code:`PUT-${Date.now()}-${Math.floor(Math.random()*900+100)}`,
        sku:L.sku, qty:Number(L.qty||0), from:L.rcvLoc||"RCV", to:L.to||null,
        status:"pending", date: new Date().toISOString().slice(0,10), ref: rec.id
      });
    });
    tx.update(recRef, { status:"received", receivedAt: now });
  });
  return { ok:true };
});

export const putawayComplete = functions.https.onCall(async (data, ctx)=>{
    if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
    const { taskId, qty, __opId } = data||{};
    return withIdem(__opId || `PUTA:${taskId}:${qty}:${ctx.auth.uid}`, async ()=>{
      const db = admin.firestore();
      const t = await db.collection("putaway_tasks").doc(taskId).get();
      if (!t.exists) throw new functions.https.HttpsError("not-found","task");
      const r:any=t.data(); if (r.status==="done") return { ok:true, already:true };
  
      const now = admin.firestore.FieldValue.serverTimestamp();
      const batch = db.batch();
      // stok hareketi (örnek)
      batch.set(db.collection("stock_ledger").doc(), {
        ref:`PUTA:${taskId}`, source:"putaway", sku:r.sku, qty:Number(qty||r.qty), loc:r.to, at: now, by: ctx.auth!.uid
      });
      batch.update(t.ref, { status:"done", doneAt: now });
      await batch.commit();
      return { ok:true };
    });
  });

/** C) Ürüne benzersiz barkod ekleme */
export const addBarcodeUnique = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, barcode } = data||{};
  if (!sku || !barcode) throw new functions.https.HttpsError("invalid-argument","sku/barcode");

  const dup = await db.collection("products").where("barcodes","array-contains", barcode).limit(1).get();
  if (!dup.empty && (dup.docs[0].data() as any).sku !== sku)
    throw new functions.https.HttpsError("failed-precondition", `Barkod ${barcode} başka üründe`);

  const p = await db.collection("products").where("sku","==", sku).limit(1).get();
  if (p.empty) throw new functions.https.HttpsError("not-found","sku");
  const cur = new Set<string>([...(p.docs[0].data()?.barcodes||[]), String(barcode)]);
  await p.docs[0].ref.update({ barcodes: Array.from(cur) });
  return { ok:true };
});


/** D) E) Kullanıcıya rol ata */
export const setUserRole = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
    // sadece admin kullanıcı rol atayabilsin
    const me = await admin.auth().getUser(context.auth.uid);
    const myRole = (me.customClaims as any)?.role || "worker";
    if (myRole!=="admin") throw new functions.https.HttpsError("permission-denied","admin only");

    const { uid, role } = data||{};
    await admin.auth().setCustomUserClaims(uid, { role });
    return { ok:true };
});


export const productLabelPdf = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku } = data||{}; if (!sku) throw new functions.https.HttpsError("invalid-argument","sku");
  const s = await db.collection("products").where("sku","==",sku).limit(1).get();
  if (s.empty) throw new functions.https.HttpsError("not-found","sku");
  const p = s.docs[0].data() as any;
  const bc = (p.barcodes||[])[0] || sku;

  const doc = new PDFDocument({ size: [226, 141] }); // 80x50mm civarı
  const chunks:any[]=[]; doc.on("data", c=>chunks.push(c)); const done = new Promise<Buffer>(res=>doc.on("end",()=>res(Buffer.concat(chunks))));
  doc.fontSize(12).text(`${sku} - ${p.name||""}`, 10, 10, { width: 206 });
  doc.fontSize(10).text(`Barkod: ${bc}`, 10, 40);
  // Basit QR (metin olarak) — prod’da gerçek barkod/QR lib eklenebilir
  doc.roundedRect(10, 60, 100, 60, 4).stroke().fontSize(8).text(`SKU:${sku}\nBAR:${bc}`, 15, 65);
  doc.end();
  const buf = await done;
  return { ok:true, pdfBase64: buf.toString("base64") };
});

/** WO başlat: status->in_progress */
export const woStart = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { woId } = data||{}; if (!woId) throw new functions.https.HttpsError("invalid-argument","woId");
  await admin.firestore().collection("work_orders").doc(woId).update({
    status:"in_progress", startedAt: admin.firestore.FieldValue.serverTimestamp()
  });
  return { ok:true };
});

/** WO hammadde tüketimi: loc'tan -qty yazar */
export const woIssue = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { woId, sku, qty, loc } = data||{};
  const n = Number(qty||0);
  if (!woId || !sku || n<=0) throw new functions.https.HttpsError("invalid-argument","woId/sku/qty>0");
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  await db.runTransaction(async tx=>{
    // (Opsiyonel) WO var mı kontrol et
    const woRef = db.collection("work_orders").doc(String(woId));
    const wo = (await tx.get(woRef)).data();
    if (!wo) throw new functions.https.HttpsError("not-found","WO");
    tx.set(db.collection("stock_ledger").doc(), {
      ref:`WOISSUE:${woId}`, source:"wo_issue",
      sku: String(sku).toUpperCase(),
      qty: -Math.abs(n),
      loc: String(loc || wo.wipLoc || "WIP").toUpperCase(),
      at: now, by: context.auth!.uid,
      lot: data?.lot || null, serials: data?.serials || null, containerId: data?.containerId || null
    });
  });
  return { ok:true };
});

/** WO üretim (receipt) — WIP'ten FG lokasyona pozitif */
export const woReceipt = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { woId, fgSku, qty, fgLoc } = data||{};
  if (!woId || !fgSku || typeof qty!=="number" || !fgLoc) throw new functions.https.HttpsError("invalid-argument","woId/fgSku/qty/fgLoc");
  const now = admin.firestore.FieldValue.serverTimestamp();

  await db.collection("stock_ledger").add({
    ref: `WO:${woId}`, source:"wo_receipt", sku: fgSku, qty: Math.abs(qty), loc: fgLoc, at: now, by: context.auth!.uid
  });
  await db.collection("work_orders").doc(woId).update({ status:"done", doneAt: now });
  await db.collection("task_audit").add({ type:"wo", action:"receipt", woId, fgSku, qty, at: now, by: context.auth!.uid });
  return { ok:true };
});

/** G) Gerekçeli stok düzeltme (sayım, fire, vb.) */
export const stockAdjust = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, loc, qty, reason } = data||{};
  if (!sku || !loc || typeof qty!=="number" || !reason) throw new functions.https.HttpsError("invalid-argument","sku/loc/qty/reason");
  const now = admin.firestore.FieldValue.serverTimestamp();
  await db.collection("stock_ledger").add({
    sku, loc, qty, source:"adjust", reason, ref:`ADJ-${Date.now()}`, at: now, by: context.auth!.uid
  });
  await db.collection("task_audit").add({ type:"adjust", sku, loc, qty, reason, at: now, by: context.auth!.uid });
  return { ok:true };
});


export const woAdvanceStep = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { woId, goodQty, scrapQty=0, hold=false } = data||{};
  if (!woId || typeof goodQty!=="number") throw new functions.https.HttpsError("invalid-argument","woId/goodQty");

  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const woRef = db.collection("work_orders").doc(woId);
  await db.runTransaction(async tx=>{
    const woSnap = await tx.get(woRef); if (!woSnap.exists) throw new functions.https.HttpsError("not-found","WO");
    const wo = woSnap.data() as any;
    const rtSnap = await db.collection("routings").doc(wo.sku).get();
    if (!rtSnap.exists) throw new functions.https.HttpsError("failed-precondition","Routing yok");
    const steps: any[] = rtSnap.data()!.steps||[];
    const idx = Number(wo.curStepIdx||0);
    const cur = steps[idx];
    const next = steps[idx+1];

    const curOutSku = cur?.outSku || wo.sku;
    const nextSku = next?.outSku ? next.outSku : wo.sku;

    tx.set(db.collection("stock_ledger").doc(), {
      ref:`WO:${woId}`, source:"wo_step_complete", sku:curOutSku, qty:-(goodQty+scrapQty),
      loc: wo.wipLoc, at: now, by: context.auth!.uid, step: cur?.op||0
    });

    if (next && !hold){
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`WO:${woId}`, source:"wo_step_wip_in", sku: nextSku, qty: goodQty,
        loc: wo.wipLoc, at: now, by: context.auth!.uid, step: next?.op||0
      });
      tx.update(woRef, { curStepIdx: idx+1, status:"in_progress" });
    } else if (!next && !hold){
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`WO:${woId}`, source:"wo_receipt", sku: wo.sku, qty: goodQty,
        loc: wo.fgLoc, at: now, by: context.auth!.uid
      });
      tx.update(woRef, { curStepIdx: idx, status:"done", doneAt: now });
    } else {
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`WO:${woId}`, source:"wo_hold", sku: curOutSku, qty: goodQty,
        loc: wo.wipLoc, at: now, by: context.auth!.uid, step: cur?.op||0
      });
      tx.update(woRef, { status:"hold" });
    }

    if (scrapQty>0){
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`WO:${woId}`, source:"wo_scrap", sku: curOutSku, qty: scrapQty,
        loc: "SCRAP", at: now, by: context.auth!.uid, step: cur?.op||0
      });
    }
  });
  return { ok:true };
});

/** GENEL TRANSFER: from-> -qty, to-> +qty (idempotency yok; UI tek sefer tetiklemeli) */
export const stockTransfer = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  requireRole(context, ["admin","supervisor","user"]);
  const { sku, from, to, qty, lot, serials, containerId } = data||{};
  const n = Number(qty||0);
  if (!sku || !from || !to || n<=0) {
    throw new functions.https.HttpsError("invalid-argument","sku/from/to/qty>0");
  }
  if (from===to) throw new functions.https.HttpsError("failed-precondition","same loc");
  const now = admin.firestore.FieldValue.serverTimestamp();
  await db.runTransaction(async tx=>{
    const common = { sku, at: now, by: context.auth!.uid, lot: lot||null, serials: serials||null, containerId: containerId||null };
    tx.set(db.collection("stock_ledger").doc(), { ...common, qty:-Math.abs(n), loc: from, source:"transfer", ref:`TR-${Date.now()}` });
    tx.set(db.collection("stock_ledger").doc(), { ...common, qty:+Math.abs(n), loc: to,   source:"transfer", ref:`TR-${Date.now()}` });
  });
  return { ok:true };
});

/** MR -> Picking Tasks  */
export const mrToPicking = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  requireRole(context, ["admin","supervisor"]);
  const { mrId, waveMode="batch" } = data||{};
  if (!mrId) throw new functions.https.HttpsError("invalid-argument","mrId");
  const mrRef = db.collection("material_requests").doc(mrId);
  const mrSnap = await mrRef.get(); if (!mrSnap.exists) throw new functions.https.HttpsError("not-found","MR");
  const mr:any = mrSnap.data();

  const waveRef = await db.collection("waves").add({ mode: waveMode, mrId, createdAt: new Date().toISOString() });
  const lines = mr.lines||[];
  for (const l of lines) {
    await db.collection("picking_tasks").add({
      code:`W${waveRef.id.slice(0,6)}-${l.sku}`,
      sku: l.sku, qty: Number(l.qty||0), from: l.from || null,
      status:"pending", date: new Date().toISOString().slice(0,10), waveId: waveRef.id, mrId
    });
  }
  await mrRef.update({ status:"released", waveId: waveRef.id });
  return { ok:true, waveId: waveRef.id };
});

/** MR → optimized wave (slotting ve konsolidasyon) */
export const mrToWaveOptimized = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");

  const { mrId, maxLinesPerWave = 120 } = data||{};
  if (!mrId) throw new functions.https.HttpsError("invalid-argument","mrId");

  // MR
  const mrSnap = await db.collection("material_requests").doc(mrId).get();
  if (!mrSnap.exists) throw new functions.https.HttpsError("not-found","MR");
  const mr:any = mrSnap.data();
  const lines = (mr.lines||[]).map((x:any)=>({ sku:String(x.sku).toUpperCase(), qty:Number(x.qty||0) }))
                               .filter((x:any)=>x.qty>0);

  // Toplam sku bazında konsolide
  const consolidated = new Map<string, number>();
  for (const l of lines) consolidated.set(l.sku, (consolidated.get(l.sku)||0) + l.qty);

  // Hangi lokasyondan toplanacak?
  type Bin = { loc:string; qty:number; seq:number };
  async function pickPlanFor(sku:string, need:number):Promise<Array<{sku:string; from:string; qty:number; seq:number}>>{
    // stok_balance'tan bu SKU'nun tüm lokasyonları
    const balSnap = await db.collection("stock_balance").where("sku","==", sku).get();
    const bins:Bin[] = [];
    for (const d of balSnap.docs){
      const loc = String((d.data() as any).loc).toUpperCase();
      const qty = Number((d.data() as any).qty||0);
      if (qty<=0) continue;
      const idx = await db.collection("loc_index").doc(loc).get();
      const seq = idx.exists ? Number((idx.data() as any).seq||999999) : 999999;
      bins.push({ loc, qty, seq });
    }
    bins.sort((a,b)=> a.seq-b.seq || a.loc.localeCompare(b.loc));
    const plan:any[] = [];
    let rem = need;
    for (const b of bins){
      if (rem<=0) break;
      const take = Math.min(b.qty, rem);
      plan.push({ sku, from:b.loc, qty: take, seq:b.seq });
      rem -= take;
    }
    if (rem>0) throw new functions.https.HttpsError("failed-precondition", `SKU ${sku} eksik: ${rem}`);
    return plan;
  }

  let tasks:any[] = [];
  for (const [sku,need] of consolidated.entries()){
    const plan = await pickPlanFor(sku, need);
    tasks.push(...plan);
  }

  // rota: seq'e göre sırala, order ata & wave oluştur
  tasks.sort((a,b)=> a.seq-b.seq || a.from.localeCompare(b.from));
  tasks = tasks.map((t,i)=>({ code:`W${Date.now().toString().slice(-6)}-${i+1}`, sku:t.sku, qty:t.qty, from:t.from, status:"pending", order:i+1 }));

  const waveRef = await db.collection("waves").add({ mrId, createdAt:new Date().toISOString(), tasks: tasks.length, strategy:"slotting" });

  const batch = db.batch();
  for (const t of tasks){
    batch.set(db.collection("picking_tasks").doc(), { ...t, waveId: waveRef.id, date: new Date().toISOString().slice(0,10) });
  }
  batch.update(db.collection("material_requests").doc(mrId), { status:"released", waveId: waveRef.id });
  await batch.commit();

  return { ok:true, waveId: waveRef.id, tasks: tasks.length };
});

/** A) STOCK LEDGER TRIGGER → stock_balance güncel tut */
export const onLedgerWrite = functions.firestore
  .document("stock_ledger/{id}")
  .onCreate(async (snap, _ctx)=>{
    const r:any = snap.data();
    const db = admin.firestore();
    const site = r.siteId || "MAIN";
    const owner = (r.owner || "OWN").toUpperCase();
    const key = `${site}__${owner}__${r.sku}__${r.loc}`.toUpperCase();
    const balRef = db.collection("stock_balance").doc(key);

    await db.runTransaction(async tx=>{
      const s = await tx.get(balRef);
      const cur = s.exists ? Number((s.data() as any).qty||0) : 0;
      tx.set(balRef, { siteId: site, owner, sku:r.sku, loc:r.loc, qty: cur + Number(r.qty||0) }, { merge:true });
    });

    // Lot/seri/konteyner bazlı alt indeks
    const lot = r.lot? String(r.lot).toUpperCase(): null;
    const cid = r.containerId? String(r.containerId).toUpperCase(): null;

    if (lot){
      const keyL = `${site}__${owner}__${r.sku}__${r.loc}__${lot}`.toUpperCase();
      const refL = db.collection("stock_balance_attr").doc(keyL);
      await db.runTransaction(async tx=>{
        const s = await tx.get(refL);
        const cur = s.exists ? Number((s.data() as any).qty||0) : 0;
        tx.set(refL, { siteId: site, owner, sku:r.sku, loc:r.loc, lot, qty: cur + Number(r.qty||0) }, { merge:true });
      });
    }

    if (Array.isArray(r.serials)){
      for (const sn of r.serials){
        const sid = String(sn).toUpperCase();
        // seri envanter izleme
        await db.collection("serial_index").doc(sid).set({
          serial:sid, sku:r.sku, lot: lot||null, lastLoc:r.loc, lastLedger:snap.id,
          qty: (Number(r.qty||0) >= 0 ? 1 : 0) // seri parçalı değilse 1/0 mantığı
        }, { merge:true });
      }
    }

    if (cid){
      await db.collection("container_index").doc(cid).set({
        containerId: cid, lastLoc: r.loc, lastLedger: snap.id
      }, { merge:true });
      // container_balance güncelle
      const keyC = `${cid}__${String(r.sku).toUpperCase()}__${String(r.loc).toUpperCase()}`;
      const refC = db.collection("container_balance").doc(keyC);
      await db.runTransaction(async tx=>{
        const s = await tx.get(refC);
        const cur = s.exists ? Number((s.data() as any).qty||0) : 0;
        tx.set(refC, {
          containerId: cid,
          sku: String(r.sku).toUpperCase(),
          loc: String(r.loc).toUpperCase(),
          qty: cur + Number(r.qty||0)
        }, { merge:true });
      });
    }
  });


/** B) PICKING: atomik claim */
exports.claimPickingTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId } = data||{}; if (!taskId) throw new functions.https.HttpsError("invalid-argument","taskId");
  const ref = db.collection("picking_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const snap = await tx.get(ref); if (!snap.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = snap.data();
    if (t.status !== "pending" || t.assignedTo) throw new functions.https.HttpsError("failed-precondition","not available");
    tx.update(ref, { status:"assigned", assignedTo: context.auth!.uid, assignedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { ok:true };
});

/** C) PICKING: complete → ledger (-from, +STAGE) */
exports.completePickingTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId, doneQty, stageLoc="STAGE" } = data||{};
  const n = Number(doneQty||0);
  if (!taskId || n<=0) throw new functions.https.HttpsError("invalid-argument","taskId/doneQty");

  const ref = db.collection("picking_tasks").doc(taskId);
  const now = admin.firestore.FieldValue.serverTimestamp();

  await db.runTransaction(async tx=>{
    const snap = await tx.get(ref); if (!snap.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = snap.data();
    if (t.assignedTo !== context.auth!.uid) throw new functions.https.HttpsError("permission-denied","not yours");
    if (t.status === "done") return;

    // ledger hareketleri
    tx.set(db.collection("stock_ledger").doc(), { ref:`PK:${taskId}`, source:"picking", sku:t.sku, qty:-Math.abs(n), loc:(t.from||"A01").toUpperCase(), at: now, by: context.auth!.uid });
    tx.set(db.collection("stock_ledger").doc(), { ref:`PK:${taskId}`, source:"picking_stage", sku:t.sku, qty:+Math.abs(n), loc: String(stageLoc).toUpperCase(), at: now, by: context.auth!.uid });

    // task kapanır
    tx.update(ref, { status:"done", doneQty:n, doneAt: now, stageLoc: String(stageLoc).toUpperCase() });
  });
  return { ok:true };
});

/** Paket oluştur: kitSku, qty, compFromLoc, kitToLoc => ledger(-components, +kit) + packages kaydı */
export const createPackage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor","user"].includes(role))
    throw new functions.https.HttpsError("permission-denied","role");

  const { kitSku, qty, compFromLoc="PACKING", kitToLoc="PACK" } = data||{};
  const n = Number(qty);
  if (!kitSku || !n || n<=0) throw new functions.https.HttpsError("invalid-argument","kitSku/qty>0");

  const now = admin.firestore.FieldValue.serverTimestamp();
  const kitSnap = await db.collection("kits").doc(kitSku).get();
  if (!kitSnap.exists) throw new functions.https.HttpsError("not-found","kit");
  const kit:any = kitSnap.data();
  const comps: {sku:string;qty:number}[] = (kit.components||[]).map((c:any)=>({ sku:String(c.sku), qty:Number(c.qty) * n }));

  const pkgRef = db.collection("packages").doc();
  await db.runTransaction(async tx=>{
    // bileşenleri düş (-), kit'i ekle (+)
    for (const c of comps) {
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`PKG:${pkgRef.id}`, source:"package", sku:c.sku, qty:-Math.abs(c.qty),
        loc: compFromLoc, at: now, by: context.auth!.uid
      });
    }
    tx.set(db.collection("stock_ledger").doc(), {
      ref:`PKG:${pkgRef.id}`, source:"package", sku: kitSku, qty: Math.abs(n),
      loc: kitToLoc, at: now, by: context.auth!.uid
    });

    tx.set(pkgRef, {
      kitSku, qty:n, compFromLoc, kitToLoc, status:"packed",
      comps, at: now, by: context.auth!.uid
    });
  });
  return { ok:true, packageId: pkgRef.id };
});

/** Paketi çöz (unpack): +components, -kit */
export const unpackPackage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");

  const { packageId } = data||{};
  if (!packageId) throw new functions.https.HttpsError("invalid-argument","packageId");

  const now = admin.firestore.FieldValue.serverTimestamp();
  const pkgRef = db.collection("packages").doc(packageId);
  const pkgSnap = await pkgRef.get(); if (!pkgSnap.exists) throw new functions.https.HttpsError("not-found","package");
  const p:any = pkgSnap.data();

  if (p.status === "unpacked") return { ok:true }; // idempotent

  await db.runTransaction(async tx=>{
    for (const c of (p.comps||[])) {
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`UNPK:${packageId}`, source:"unpack", sku:c.sku, qty:+Math.abs(c.qty),
        loc: p.compFromLoc || "PACKING", at: now, by: context.auth!.uid
      });
    }
    tx.set(db.collection("stock_ledger").doc(), {
      ref:`UNPK:${packageId}`, source:"unpack", sku:p.kitSku, qty:-Math.abs(p.qty),
      loc: p.kitToLoc || "PACK", at: now, by: context.auth!.uid
    });
    tx.update(pkgRef, { status:"unpacked", unpackedAt: now, unpackedBy: context.auth!.uid });
  });
  return { ok:true };
});
    
/** SEVK: STAGE'den düş; opsiyonel hedef lokasyona (örn. INTRANSIT/CUST) yaz */
export const shipFromStage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, qty, stageLoc="STAGE", toLoc=null, shipmentId=null } = data||{};
  const n = Number(qty||0);
  if (!sku || n<=0) throw new functions.https.HttpsError("invalid-argument","sku/qty>0");

  const now = admin.firestore.FieldValue.serverTimestamp();

  // Sevkiyat kaydı (opsiyonel otomatik)
  let shipRef: FirebaseFirestore.DocumentReference | null = null;
  if (shipmentId) {
    shipRef = db.collection("shipments").doc(String(shipmentId));
  } else {
    shipRef = db.collection("shipments").doc();
    await shipRef.set({
      status: "open",
      createdAt: now,
      by: context.auth!.uid,
    }, { merge: true });
  }

  await db.runTransaction(async tx=>{
    const ref = db.collection("stock_ledger").doc();
    // 1) STAGE'den düş
    tx.set(ref, {
      ref: `SHIP:${shipRef!.id}`,
      source: "ship",
      sku: String(sku).toUpperCase(),
      qty: -Math.abs(n),
      loc: String(stageLoc).toUpperCase(),
      at: now,
      by: context.auth!.uid
    });
    // 2) İstenirse hedefe yaz (+), örn. INTRANSIT/CUST
    if (toLoc) {
      tx.set(db.collection("stock_ledger").doc(), {
        ref: `SHIP:${shipRef!.id}`,
        source: "ship_to",
        sku: String(sku).toUpperCase(),
        qty: +Math.abs(n),
        loc: String(toLoc).toUpperCase(),
        at: now,
        by: context.auth!.uid
      });
    }
    // 3) Shipment line
    tx.set(db.collection("shipment_lines").doc(), {
      shipmentId: shipRef!.id,
      sku: String(sku).toUpperCase(),
      qty: n,
      from: String(stageLoc).toUpperCase(),
      to: toLoc ? String(toLoc).toUpperCase() : null,
      at: now,
      by: context.auth!.uid
    });
  });

  return { ok:true, shipmentId: shipRef!.id };
});

/** Shipments kapat (opsiyonel) */
export const closeShipment = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { shipmentId } = data||{};
  if (!shipmentId) throw new functions.https.HttpsError("invalid-argument","shipmentId");
  await admin.firestore().collection("shipments").doc(String(shipmentId)).set(
    { status:"closed", closedAt: admin.firestore.FieldValue.serverTimestamp(), closedBy: context.auth!.uid },
    { merge:true }
  );
  return { ok:true };
});

/** CYCLE COUNT (tek satır): sayım farkını ledger'a yazar (count_adjust) */
export const postCycleLine = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, loc, countedQty } = data||{};
  const n = Number(countedQty);
  if (!sku || !loc || Number.isNaN(n)) throw new functions.https.HttpsError("invalid-argument","sku/loc/count");
  const now = admin.firestore.FieldValue.serverTimestamp();
  const key = `${String(sku).toUpperCase()}__${String(loc).toUpperCase()}`;
  const balRef = db.collection("stock_balance").doc(key);
  const balSnap = await balRef.get();
  const cur = balSnap.exists ? Number((balSnap.data() as any).qty || 0) : 0;
  const delta = n - cur;
  if (delta === 0) return { ok:true, delta:0 };

  await db.runTransaction(async tx=>{
    tx.set(db.collection("stock_ledger").doc(), {
      ref:`CC:${Date.now()}`, source: delta>0 ? "count_adjust_in":"count_adjust_out",
      sku: String(sku).toUpperCase(),
      qty: delta, // pozitif veya negatif
      loc: String(loc).toUpperCase(),
      at: now, by: context.auth!.uid
    });
  });
  return { ok:true, delta };
});

/** Sayım oturumu başlat */
export const startCountSession = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { name="Cycle-"+Date.now(), notes=null } = data||{};
  const ref = await admin.firestore().collection("count_sessions").add({
    name, notes, status:"open", createdAt: admin.firestore.FieldValue.serverTimestamp(), by: context.auth!.uid
  });
  return { ok:true, sessionId: ref.id };
});

/** Lokasyon kilidi al */
export const lockCountLoc = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sessionId, loc } = data||{};
  if (!sessionId || !loc) throw new functions.https.HttpsError("invalid-argument","sessionId/loc");
  const id = `${sessionId}__${String(loc).toUpperCase()}`;
  const ref = db.collection("count_locks").doc(id);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref);
    if (s.exists()){
      const v:any = s.data();
      if (v.by !== context.auth!.uid) throw new functions.https.HttpsError("failed-precondition","locked");
    }
    tx.set(ref, { sessionId, loc: String(loc).toUpperCase(), by: context.auth!.uid, at: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { ok:true };
});

/** Satır yaz (oturum) */
export const postCountLineToSession = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sessionId, sku, loc, countedQty } = data||{};
  if (!sessionId || !sku || !loc || typeof countedQty!=="number") throw new functions.https.HttpsError("invalid-argument","args");
  const id = `${sessionId}__${String(loc).toUpperCase()}__${String(sku).toUpperCase()}`;
  await admin.firestore().collection("count_session_lines").doc(id).set({
    sessionId, sku: String(sku).toUpperCase(), loc: String(loc).toUpperCase(), counted: countedQty,
    by: context.auth!.uid, at: admin.firestore.FieldValue.serverTimestamp()
  }, { merge:true });
  return { ok:true };
});

/** Oturumu kapat ve farkları ledger'a yaz */
export const finalizeCountSession = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
  const { sessionId } = data||{};
  if (!sessionId) throw new functions.https.HttpsError("invalid-argument","sessionId");
  const now = admin.firestore.FieldValue.serverTimestamp();

  const linesSnap = await db.collection("count_session_lines").where("sessionId","==", sessionId).get();
  const batch = db.batch();

  for (const d of linesSnap.docs){
    const ln:any = d.data();
    const key = `${ln.sku}__${ln.loc}`;
    const balSnap = await db.collection("stock_balance").doc(key).get();
    const cur = balSnap.exists ? Number((balSnap.data() as any).qty||0) : 0;
    const delta = Number(ln.counted||0) - cur;
    if (delta !== 0){
      batch.set(db.collection("stock_ledger").doc(), {
        ref:`CCS:${sessionId}`, source: delta>0 ? "count_adjust_in":"count_adjust_out",
        sku: ln.sku, qty: delta, loc: ln.loc, at: now, by: context.auth!.uid
      });
    }
  }
  batch.set(db.collection("count_sessions").doc(sessionId), { status:"closed", closedAt: now, closedBy: context.auth!.uid }, { merge:true });
  await batch.commit();
  return { ok:true };
});

/** Yardımcılar */
type LocIdx = { loc:string; type?: "PICK"|"RESERVE"; zone?:string; seq?:number; allowSkus?: string[] };
async function getLocIndex(db: FirebaseFirestore.Firestore): Promise<Map<string,LocIdx>>{
  const snap = await db.collection("loc_index").get();
  const m = new Map<string,LocIdx>();
  for (const d of snap.docs) m.set(d.id.toUpperCase(), { loc:d.id.toUpperCase(), ...(d.data() as any) });
  return m;
}
type SlotRule = { skuPrefix?:string; preferZones?:string[]; pickMin?:number; pickMax?:number; };
async function getRules(db: FirebaseFirestore.Firestore): Promise<SlotRule[]>{
  const snap = await db.collection("slotting_rules").get();
  return snap.docs.map(d => ({ ...(d.data() as any) })) as SlotRule[];
}
function matchRule(rules:SlotRule[], sku:string): SlotRule|undefined {
  const s = sku.toUpperCase();
  // en uzun prefix öncelikli
  const candidates = rules.filter(r => r.skuPrefix && s.startsWith(String(r.skuPrefix).toUpperCase()));
  return candidates.sort((a,b)=> (b.skuPrefix?.length||0) - (a.skuPrefix?.length||0))[0];
}

/** ========== TOP-UP (Replenishment) ========== */
/** İkmal görevleri üret: pickMin altındaki SKU'lar için RESERVE->PICK görevleri */
export const generateTopUps = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
  const { limit = 50 } = data||{};
  const db = admin.firestore(); const rules = await getRules(db); const locIdx = await getLocIndex(db);

  // Tüm SKU total listesi
  const totalsSnap = await db.collection("stock_totals").get();
  let made = 0;

  for (const tDoc of totalsSnap.docs){
    if (made >= Number(limit)) break;
    const sku = tDoc.id.toUpperCase();
    const rule = matchRule(rules, sku);
    if (!rule || !rule.pickMin || !rule.pickMax || rule.pickMax<=rule.pickMin) continue;

    // PICK bakiyesi ve RESERVE bakiyesi
    const balSnap = await db.collection("stock_balance").where("sku","==", sku).get();
    let pickQty = 0; const reserveBins: {loc:string; qty:number}[] = []; const pickBins: {loc:string; qty:number; zone?:string; seq?:number}[] = [];
    for (const b of balSnap.docs){
      const loc = String((b.data() as any).loc).toUpperCase();
      const qty = Number((b.data() as any).qty||0);
      const idx = locIdx.get(loc);
      if (!idx) continue;
      if (idx.type === "PICK") { pickQty += qty; pickBins.push({ loc, qty, zone: idx.zone, seq: idx.seq||999999 }); }
      if (idx.type === "RESERVE") { reserveBins.push({ loc, qty }); }
    }
    if (pickQty >= rule.pickMin!) continue; // ihtiyaç yok

    // hedef PICK lokasyon: tercihli zone → mevcut en düşük qty'li bin
    let candidateBins = pickBins;
    if (rule.preferZones?.length) candidateBins = candidateBins.filter(b => rule.preferZones!.includes(String(b.zone||"")));
    candidateBins.sort((a,b)=> (a.qty-b.qty) || (a.seq! - b.seq!));
    const target = candidateBins[0];
    if (!target) continue;

    const need = Math.min(rule.pickMax! - pickQty, (rule.pickMax! - target.qty));
    if (need <= 0) continue;

    // Kaynak: en yüksek qty'li RESERVE
    reserveBins.sort((a,b)=> b.qty - a.qty);
    const from = reserveBins.find(r => r.qty>0);
    if (!from) continue;

    await db.collection("replenishment_tasks").add({
      sku, qty: need, from: from.loc, to: target.loc, status:"pending",
      createdAt: new Date().toISOString(), strategy:"minmax", rule: rule.skuPrefix||null
    });
    made++;
  }
  return { ok:true, created: made };
});

/** Replenishment claim/complete */
export const claimReplTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId } = data||{}; if (!taskId) throw new functions.https.HttpsError("invalid-argument","taskId");
  const db = admin.firestore(); const ref = db.collection("replenishment_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data();
    if (t.status!=="pending" || t.assignedTo) throw new functions.https.HttpsError("failed-precondition","not available");
    tx.update(ref, { status:"assigned", assignedTo: context.auth!.uid, assignedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { ok:true };
});
export const completeReplTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId, doneQty } = data||{}; const n = Number(doneQty||0);
  if (!taskId || n<=0) throw new functions.https.HttpsError("invalid-argument","taskId/doneQty");
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection("replenishment_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data();
    if (t.assignedTo !== context.auth!.uid) throw new functions.https.HttpsError("permission-denied","not yours");
    if (t.status==="done") return;
    tx.set(db.collection("stock_ledger").doc(), { ref:`REPL:${taskId}`, source:"repl_from", sku:t.sku, qty:-Math.abs(n), loc:String(t.from).toUpperCase(), at: now, by: context.auth!.uid });
    tx.set(db.collection("stock_ledger").doc(), { ref:`REPL:${taskId}`, source:"repl_to",   sku:t.sku, qty:+Math.abs(n), loc:String(t.to).toUpperCase(),   at: now, by: context.auth!.uid });
    tx.update(ref, { status:"done", doneQty:n, doneAt: now });
  });
  return { ok:true };
});

/** ========== PUTAWAY (RCV→Raf) ========== */
/** yardımcı: belirli LOC'un toplam yükünü hesapla (units/weight/cube) */
async function calcLocLoad(db: FirebaseFirestore.Firestore, loc:string){
  const snap = await db.collection("stock_balance").where("loc","==", loc).get();
  let units = 0, weight = 0, cube = 0;
  for (const d of snap.docs){
    const r:any = d.data(); const qty = Number(r.qty||0);
    if (qty<=0) continue; units += qty;
    const p = await db.collection("products").doc(String(r.sku).toUpperCase()).get();
    const pw = p.exists ? Number((p.data() as any).unitWeight||0) : 0;
    const pc = p.exists ? Number((p.data() as any).unitCube||0)   : 0;
    weight += qty * pw; cube += qty * pc;
  }
  return { units, weight, cube };
}

/** daha akıllı PUTAWAY: kapasite + allowSkus + zone */
export const generatePutawayTasks = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { rcvLoc="RCV", limit=100 } = data||{};
  const db = admin.firestore(); const locIdx = await getLocIndex(db); const rules = await getRules(db);

  const rcv = String(rcvLoc).toUpperCase();
  const rcvSnap = await db.collection("stock_balance").where("loc","==", rcv).get();

  let created = 0;
  for (const d of rcvSnap.docs){
    if (created >= Number(limit)) break;
    const row:any = d.data(); const sku = String(row.sku).toUpperCase();
    let qty = Number(row.qty||0); if (qty<=0) continue;

    const rule = matchRule(rules, sku);

    // uygun PICK lokasyon adayları
    const picks: Array<{loc:string; seq:number; idx:LocIdx}> = [];
    for (const [loc, idx] of locIdx.entries()){
      if (idx.type !== "PICK") continue;
      if ((idx as any).allowSkus && Array.isArray((idx as any).allowSkus) && !(idx as any).allowSkus.includes(sku)) continue;
      if (rule?.preferZones?.length && !rule.preferZones.includes(String(idx.zone||""))) continue;
      picks.push({ loc, seq: idx.seq || 999999, idx });
    }
    // az doludan ve yürüyüş sırasına göre
    const scored: Array<{loc:string; freeUnits:number; freeW:number; freeC:number; seq:number}> = [];
    for (const p of picks){
      const capU = (p.idx as any).maxUnits ?? Infinity;
      const capW = (p.idx as any).maxWeight ?? Infinity;
      const capC = (p.idx as any).maxCube   ?? Infinity;
      const load = await calcLocLoad(db, p.loc);
      scored.push({
        loc: p.loc,
        freeUnits: Math.max(0, capU - load.units),
        freeW: Math.max(0, capW - load.weight),
        freeC: Math.max(0, capC - load.cube),
        seq: p.seq
      });
    }
    scored.sort((a,b)=> (b.freeUnits - a.freeUnits) || (a.seq - b.seq));

    // ürün ölçüleri
    const pr = await db.collection("products").doc(sku).get();
    const uW = pr.exists ? Number((pr.data() as any).unitWeight||0) : 0;
    const uC = pr.exists ? Number((pr.data() as any).unitCube||0)   : 0;

    for (const s of scored){
      if (qty<=0) break;
      const byUnits = s.freeUnits===Infinity ? qty : Math.min(qty, s.freeUnits);
      const byW = (s.freeW===Infinity || uW===0) ? byUnits : Math.min(byUnits, Math.floor(s.freeW / uW));
      const byC = (s.freeC===Infinity || uC===0) ? byW     : Math.min(byW, Math.floor(s.freeC / uC));
      const move = Math.max(0, byC);
      if (!move) continue;

      await db.collection("putaway_tasks").add({
        sku, qty: move, from: rcv, to: s.loc, status:"pending",
        createdAt: new Date().toISOString(), strategy:"capacity"
      });
      qty -= move; created += 1;
    }
  }
  return { ok:true, created };
});

export const claimPutawayTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId } = data||{}; if (!taskId) throw new functions.https.HttpsError("invalid-argument","taskId");
  const db = admin.firestore(); const ref = db.collection("putaway_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data();
    if (t.status!=="pending" || t.assignedTo) throw new functions.https.HttpsError("failed-precondition","not available");
    tx.update(ref, { status:"assigned", assignedTo: context.auth!.uid, assignedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { ok:true };
});
export const completePutawayTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId, doneQty } = data||{}; const n = Number(doneQty||0);
  if (!taskId || n<=0) throw new functions.https.HttpsError("invalid-argument","taskId/doneQty");
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection("putaway_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data();
    if (t.assignedTo !== context.auth!.uid) throw new functions.https.HttpsError("permission-denied","not yours");
    if (t.status==="done") return;
    tx.set(db.collection("stock_ledger").doc(), { ref:`PA:${taskId}`, source:"putaway_from", sku:t.sku, qty:-Math.abs(n), loc:String(t.from).toUpperCase(), at: now, by: context.auth!.uid });
    tx.set(db.collection("stock_ledger").doc(), { ref:`PA:${taskId}`, source:"putaway_to",   sku:t.sku, qty:+Math.abs(n), loc:String(t.to).toUpperCase(),   at: now, by: context.auth!.uid });
    tx.update(ref, { status:"done", doneQty:n, doneAt: now });
  });
  return { ok:true };
});

/** Replenishment simülasyonu: Days-of-Cover + öneri */
export const simulateReplenishment = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { days=14, skuPrefix=null } = data||{};
  const db = admin.firestore(); const locIdx = await getLocIndex(db);

  // hedef SKUs: totals koleksiyonundan
  const totSnap = await db.collection("stock_totals").get();
  const now = new Date(); const from = new Date(now.getTime() - Number(days)*86400000);

  const results:any[] = [];
  for (const t of totSnap.docs){
    const sku = t.id.toUpperCase();
    if (skuPrefix && !sku.startsWith(String(skuPrefix).toUpperCase())) continue;

    // PICK bakiyesi
    const balSnap = await db.collection("stock_balance").where("sku","==", sku).get();
    let pickQty = 0;
    for (const b of balSnap.docs){
      const loc = String((b.data() as any).loc).toUpperCase();
      const idx = locIdx.get(loc); if (idx?.type === "PICK") pickQty += Number((b.data() as any).qty||0);
    }

    // sevk hızı: ledger'da ship kaynakları
    const ledSnap = await db.collection("stock_ledger")
      .where("sku","==", sku)
      .where("at", ">=", admin.firestore.Timestamp.fromDate(from))
      .get();
    let shipped = 0;
    for (const l of ledSnap.docs){
      const r:any = l.data();
      if (String(r.source).startsWith("ship")) shipped += Math.abs(Number(r.qty||0));
    }
    const avgDaily = shipped / Math.max(1, Number(days));
    const doc = avgDaily>0 ? pickQty / avgDaily : Infinity;

    results.push({ sku, pickQty, shipped, avgDaily, daysOfCover: doc });
  }
  return { ok:true, items: results.sort((a,b)=> (a.daysOfCover - b.daysOfCover)) };
});

/** Paket başlat: sanal lokasyon PKG:{id} */
export const startPackage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { fromLoc="STAGE", toLoc=null, refCode=null } = data||{};
  const docRef = await db.collection("packages").add({
    status:"open", fromLoc:String(fromLoc).toUpperCase(), toLoc: toLoc? String(toLoc).toUpperCase(): null,
    refCode: refCode||null, createdAt: admin.firestore.FieldValue.serverTimestamp(), by: context.auth!.uid
  });
  return { ok:true, packageId: docRef.id, pkgLoc: `PKG:${docRef.id}` };
});

/** Pakete satır ekle: fromLoc'dan -, PKG:{id}'ye + */
export const addToPackage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { packageId, sku, qty, fromLoc } = data||{};
  const n = Number(qty||0);
  if (!packageId || !sku || !fromLoc || n<=0) throw new functions.https.HttpsError("invalid-argument","args");
  const now = admin.firestore.FieldValue.serverTimestamp();
  const pkgRef = db.collection("packages").doc(String(packageId));
  const pkgSnap = await pkgRef.get(); if (!pkgSnap.exists) throw new functions.https.HttpsError("not-found","package");
  const pkg:any = pkgSnap.data(); if (pkg.status!=="open") throw new functions.https.HttpsError("failed-precondition","closed");

  await db.runTransaction(async tx=>{
    const lid = db.collection("package_lines").doc();
    tx.set(lid, { packageId, sku:String(sku).toUpperCase(), qty:n, from:String(fromLoc).toUpperCase(), at: now, by: context.auth!.uid });
    tx.set(db.collection("stock_ledger").doc(), { ref:`PKG:${packageId}`, source:"pkg_add_from", sku:String(sku).toUpperCase(), qty:-n, loc:String(fromLoc).toUpperCase(), at: now, by: context.auth!.uid });
    tx.set(db.collection("stock_ledger").doc(), { ref:`PKG:${packageId}`, source:"pkg_add_to",   sku:String(sku).toUpperCase(), qty:+n, loc:`PKG:${packageId}`, at: now, by: context.auth!.uid });
  });
  return { ok:true };
});

/** Paket kapat (mühür) */
export const closePackage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { packageId, sealCode=null } = data||{};
  if (!packageId) throw new functions.https.HttpsError("invalid-argument","packageId");
  await admin.firestore().collection("packages").doc(String(packageId))
    .set({ status:"closed", sealCode, closedAt: admin.firestore.FieldValue.serverTimestamp(), closedBy: context.auth!.uid }, { merge:true });
  return { ok:true };
});

/** Paketi sevk: PKG:{id} lokasyonundan düş; hedefe yaz (opsiyonel) */
export const shipPackage = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { packageId, toLoc="INTRANSIT" } = data||{};
  if (!packageId) throw new functions.https.HttpsError("invalid-argument","packageId");
  const now = admin.firestore.FieldValue.serverTimestamp();
  const pkgLoc = `PKG:${packageId}`;

  const lines = await db.collection("package_lines").where("packageId","==", String(packageId)).get();
  if (lines.empty) throw new functions.https.HttpsError("failed-precondition","empty");

  const shipRef = db.collection("shipments").doc();
  await shipRef.set({ status:"open", by: context.auth!.uid, createdAt: now }, { merge:true });

  const batch = db.batch();
  for (const d of lines.docs){
    const ln:any = d.data();
    batch.set(db.collection("stock_ledger").doc(), { ref:`PKGSHIP:${packageId}`, source:"pkg_ship_from", sku: ln.sku, qty: -Math.abs(ln.qty), loc: pkgLoc, at: now, by: context.auth!.uid });
    batch.set(db.collection("stock_ledger").doc(), { ref:`PKGSHIP:${packageId}`, source:"pkg_ship_to",   sku: ln.sku, qty: +Math.abs(ln.qty), loc: String(toLoc).toUpperCase(), at: now, by: context.auth!.uid });
    batch.set(db.collection("shipment_lines").doc(), { shipmentId: shipRef.id, sku: ln.sku, qty: ln.qty, from: pkgLoc, to: String(toLoc).toUpperCase(), at: now, by: context.auth!.uid });
  }
  batch.set(admin.firestore().collection("shipments").doc(shipRef.id), { packageId, status:"closed", closedAt: now, closedBy: context.auth!.uid }, { merge:true });
  await batch.commit();
  return { ok:true, shipmentId: shipRef.id };
});

/** RMA oluştur (giriş) */
export const createRMA = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
  const { customer=null, lines=[] } = data||{};
  const now = admin.firestore.FieldValue.serverTimestamp();
  const rmaRef = await db.collection("rma").add({ status:"received", customer, createdAt: now, by: context.auth!.uid });
  const batch = db.batch();
  for (const l of lines){
    const sku = String(l.sku).toUpperCase(); const qty = Number(l.qty||0); if (qty<=0) continue;
    batch.set(db.collection("rma_lines").doc(), { rmaId: rmaRef.id, sku, qty, at: now });
    // fiziki giriş: RTV lokasyonuna
    batch.set(db.collection("stock_ledger").doc(), { ref:`RMA:${rmaRef.id}`, source:"rma_receive", sku, qty:+qty, loc:"RTV", at: now, by: context.auth!.uid });
    // QC task
    batch.set(db.collection("qc_tasks").doc(), { rmaId: rmaRef.id, sku, qty, from:"RTV", status:"pending", createdAt: now });
  }
  await batch.commit();
  return { ok:true, rmaId: rmaRef.id };
});

/** QC tamamla: restock/scrap kararına göre hareket yaz */
export const completeQCTask = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId, decision, toLoc="RESERVE", scrapLoc="SCRAP", qty } = data||{};
  const n = Number(qty||0); if (!taskId || !decision || n<=0) throw new functions.https.HttpsError("invalid-argument","args");
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection("qc_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data(); if (t.status==="done") return;
    const target = decision==="restock" ? String(toLoc).toUpperCase() : String(scrapLoc).toUpperCase();
    const src = String(t.from||"RTV").toUpperCase();
    tx.set(db.collection("stock_ledger").doc(), { ref:`QC:${taskId}`, source:"qc_from", sku:t.sku, qty:-Math.abs(n), loc: src, at: now, by: context.auth!.uid });
    tx.set(db.collection("stock_ledger").doc(), { ref:`QC:${taskId}`, source:"qc_to",   sku:t.sku, qty:+Math.abs(n), loc: target, at: now, by: context.auth!.uid });
    tx.update(ref, { status:"done", decision, to: target, doneQty:n, doneAt: now });
  });
  return { ok:true };
});
    
export const traceSerialOrLot = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { serial=null, lot=null, sku=null } = data||{};
  if (serial){
    const sid = String(serial).toUpperCase();
    const idx = await db.collection("serial_index").doc(sid).get();
    const hist = await db.collection("stock_ledger").where("serials","array-contains", sid).orderBy("at","desc").limit(50).get();
    return { ok:true, type:"serial", index: idx.exists? idx.data(): null, history: hist.docs.map(d=>d.data()) };
  }
  if (lot && sku){
    const l = String(lot).toUpperCase(); const s = String(sku).toUpperCase();
    const bal = await db.collection("stock_balance_attr").where("lot","==", l).where("sku","==", s).get();
    const hist = await db.collection("stock_ledger").where("lot","==", l).where("sku","==", s).orderBy("at","desc").limit(100).get();
    return { ok:true, type:"lot", balances: bal.docs.map(d=>d.data()), history: hist.docs.map(d=>d.data()) };
  }
  throw new functions.https.HttpsError("invalid-argument","serial veya (lot+sku) ver");
});

/** RCV receive: lot/serial/container destekli */
export const receiveToRCV = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, qty, lot=null, serials=null, containerId=null, loc="RCV" } = data||{};
  const n = Number(qty||0);
  if (!sku || n<=0) throw new functions.https.HttpsError("invalid-argument","sku/qty");
  if (Array.isArray(serials) && serials.length && serials.length !== n) {
    throw new functions.https.HttpsError("invalid-argument","serials length != qty");
  }
  const now = admin.firestore.FieldValue.serverTimestamp();
  await db.collection("stock_ledger").add({
    ref:`RCV:${Date.now()}`, source:"rcv_in",
    sku:String(sku).toUpperCase(), qty:+n, loc:String(loc).toUpperCase(),
    lot: lot? String(lot).toUpperCase(): null,
    serials: Array.isArray(serials)&&serials.length? serials.map((s:string)=>String(s).toUpperCase()): null,
    containerId: containerId? String(containerId).toUpperCase(): null,
    at: now, by: context.auth!.uid
  });
  return { ok:true };
});

/** Container sayım satırı yaz */
export const postContainerCount = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { containerId, sku, countedQty } = data||{};
  const n = Number(countedQty);
  if (!containerId || !sku || Number.isNaN(n)) throw new functions.https.HttpsError("invalid-argument","args");
  const id = `${String(containerId).toUpperCase()}__${String(sku).toUpperCase()}`;
  await db.collection("container_counts").doc(id).set({
    containerId: String(containerId).toUpperCase(),
    sku: String(sku).toUpperCase(),
    counted: n,
    by: context.auth!.uid,
    at: admin.firestore.FieldValue.serverTimestamp()
  }, { merge:true });
  return { ok:true };
});

/** Container sayım finalize → ledger delta */
export const finalizeContainerCount = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { containerId } = data||{};
  if (!containerId) throw new functions.https.HttpsError("invalid-argument","containerId");
  const cid = String(containerId).toUpperCase();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const snap = await db.collection("container_counts").where("containerId","==", cid).get();

  for (const d of snap.docs){
    const ln:any = d.data();
    // son lokasyonu container index'ten çöz
    const cidx = await db.collection("container_index").doc(cid).get();
    const lastLoc = cidx.exists ? String((cidx.data() as any).lastLoc||"RCV") : "RCV";

    const balKey = `${ln.sku}__${lastLoc}`.toUpperCase();
    const balSnap = await db.collection("stock_balance").doc(balKey).get();
    const cur = balSnap.exists ? Number((balSnap.data() as any).qty||0) : 0;

    const delta = ln.counted - cur;
    if (delta !== 0){
      await db.collection("stock_ledger").add({
        ref:`CC-C:${cid}`, source: delta>0?"cont_adjust_in":"cont_adjust_out",
        sku: ln.sku, qty: delta, loc: lastLoc, at: now, by: context.auth!.uid,
        containerId: cid
      });
    }
  }
  return { ok:true };
});

/** OTIF raporu (son X gün) */
export const reportOTIF = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { days=30 } = data||{};
  const now = new Date(); const from = new Date(now.getTime() - Number(days)*86400000);

  // planlar
  const plans = await db.collection("plans").where("promisedDate", ">=", from).get();

  const rows:any[] = [];
  for (const p of plans.docs){
    const pl:any = p.data();
    const promised = pl.promisedDate?.toDate?.() || new Date(pl.promisedDate);
    const shipSnap = await db.collection("shipment_lines").where("sku","in", pl.lines.map((l:any)=>l.sku)).limit(1000).get();
    const bySku = new Map<string, number>();
    const bySkuOnTime = new Map<string, number>();

    for (const s of shipSnap.docs){
      const ln:any = s.data();
      const sh = await db.collection("shipments").doc(ln.shipmentId).get();
      const closed = sh.exists ? (sh.data() as any).closedAt : null;
      const closedAt = closed?.toDate?.() || null;
      const shippedQty = Number(ln.qty||0);
      bySku.set(ln.sku, (bySku.get(ln.sku)||0) + shippedQty);
      if (closedAt && closedAt <= promised) bySkuOnTime.set(ln.sku, (bySkuOnTime.get(ln.sku)||0) + shippedQty);
    }

    const fullOK = pl.lines.every((l:any)=> (bySku.get(l.sku)||0) >= Number(l.qty||0));
    const onTimeOK = pl.lines.every((l:any)=> (bySkuOnTime.get(l.sku)||0) >= Number(l.qty||0));

    rows.push({
      id: p.id, code: pl.code, promised: promised.toISOString().slice(0,10),
      full: fullOK, onTime: onTimeOK, otif: fullOK && onTimeOK
    });
  }

  const kpi = {
    total: rows.length,
    otif: rows.filter(r=>r.otif).length,
    full: rows.filter(r=>r.full).length,
    onTime: rows.filter(r=>r.onTime).length
  };
  return { ok:true, kpi, rows };
});

/** CSV'den gelen ASN satırlarını yaz ve opsiyonel RCV alımını otomatik yap */
export const importASN = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");

  const { supplier=null, autoReceive=false, rows=[] } = data||{};
  if (!Array.isArray(rows) || !rows.length) throw new functions.https.HttpsError("invalid-argument","rows[]");

  const now = admin.firestore.FieldValue.serverTimestamp();
  const asnRef = await db.collection("asn").add({ supplier, status: autoReceive? "received":"open", createdAt: now, by: context.auth!.uid });

  const batch = db.batch();
  for (const r of rows){
    const sku = String(r.sku).toUpperCase();
    const qty = Number(r.qty||0); if (qty<=0) continue;
    const lot = r.lot? String(r.lot).toUpperCase(): null;
    const containerId = r.containerId? String(r.containerId).toUpperCase(): null;
    const serials = Array.isArray(r.serials)&&r.serials.length ? r.serials.map((s:string)=>String(s).toUpperCase()) : null;

    batch.set(db.collection("asn_lines").doc(), { asnId: asnRef.id, sku, qty, lot, serials, containerId, at: now });

    if (autoReceive){
      batch.set(db.collection("stock_ledger").doc(), {
        ref:`ASN:${asnRef.id}`, source:"rcv_in",
        sku, qty:+qty, loc:"RCV", lot, serials, containerId, at: now, by: context.auth!.uid
      });
    }
  }
  await batch.commit();
  return { ok:true, asnId: asnRef.id };
});

/** Tüm konteyneri bir lokasyondan diğerine transfer et */
export const moveContainer = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { containerId, from, to } = data||{};
  if (!containerId || !from || !to) throw new functions.https.HttpsError("invalid-argument","args");
  const now = admin.firestore.FieldValue.serverTimestamp();
  const cid = String(containerId).toUpperCase();
  const locFrom = String(from).toUpperCase(); const locTo = String(to).toUpperCase();

  const snap = await db.collection("container_balance")
    .where("containerId","==", cid).where("loc","==", locFrom).get();
  if (snap.empty) return { ok:true, moved:0 };

  const batch = db.batch(); let moved=0;
  for (const d of snap.docs){
    const row:any = d.data(); if (Number(row.qty||0)<=0) continue;
    const sku = String(row.sku).toUpperCase(); const qty = Number(row.qty);
    batch.set(db.collection("stock_ledger").doc(), { ref:`CMOVE:${cid}`, source:"cont_move_out", sku, qty:-qty, loc:locFrom, at:now, by:context.auth!.uid, containerId: cid });
    batch.set(db.collection("stock_ledger").doc(), { ref:`CMOVE:${cid}`, source:"cont_move_in",  sku, qty:+qty, loc:locTo,   at:now, by:context.auth!.uid, containerId: cid });
    moved += qty;
  }
  await batch.commit();
  return { ok:true, moved };
});

/** Konteyner split: mevcut konteynerden yeni konteynere sku-qty listesi aktar */
export const splitContainer = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { fromContainer, toContainer, loc, items=[] } = data||{};
  const now = admin.firestore.FieldValue.serverTimestamp();
  const src = String(fromContainer).toUpperCase(); const dst = String(toContainer).toUpperCase();
  const L = String(loc).toUpperCase();

  const batch = db.batch();
  for (const it of items){
    const sku = String(it.sku).toUpperCase(); const qty = Number(it.qty||0);
    if (qty<=0) continue;
    batch.set(db.collection("stock_ledger").doc(), { ref:`CSPLIT:${src}->${dst}`, source:"cont_split_out", sku, qty:-qty, loc:L, at:now, by:context.auth!.uid, containerId: src });
    batch.set(db.collection("stock_ledger").doc(), { ref:`CSPLIT:${src}->${dst}`, source:"cont_split_in",  sku, qty:+qty, loc:L, at:now, by:context.auth!.uid, containerId: dst });
  }
  await batch.commit();
  return { ok:true };
});

/** Konteyner merge: birden fazlasını tek hedefte birleştir */
export const mergeContainers = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sourceContainers=[], targetContainer, loc } = data||{};
  const now = admin.firestore.FieldValue.serverTimestamp();
  const dst = String(targetContainer).toUpperCase(); const L = String(loc).toUpperCase();

  const batch = db.batch();
  for (const c of sourceContainers){
    const cid = String(c).toUpperCase();
    const snap = await db.collection("container_balance").where("containerId","==", cid).where("loc","==", L).get();
    for (const d of snap.docs){
      const r:any = d.data(); const sku = String(r.sku).toUpperCase(); const qty = Number(r.qty||0);
      if (qty<=0) continue;
      batch.set(db.collection("stock_ledger").doc(), { ref:`CMERGE:${cid}->${dst}`, source:"cont_merge_out", sku, qty:-qty, loc:L, at:now, by:context.auth!.uid, containerId: cid });
      batch.set(db.collection("stock_ledger").doc(), { ref:`CMERGE:${cid}->${dst}`, source:"cont_merge_in",  sku, qty:+qty, loc:L, at:now, by:context.auth!.uid, containerId: dst });
    }
  }
  await batch.commit();
  return { ok:true };
});

/** ASN'i kapat ve RCV'deki satırlara putaway görevleri yaz */
export const closeASNAndGeneratePutaway = functions.https.onCall(async (data, context)=>{
    if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
    const role = (context.auth.token as any)?.role || "user";
    if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
    const { asnId, rcvLoc="RCV" } = data||{};
    if (!asnId) throw new functions.https.HttpsError("invalid-argument","asnId");

    const db = admin.firestore();
    const asn = await db.collection("asn").doc(String(asnId)).get();
    if (!asn.exists) throw new functions.https.HttpsError("not-found","asn");
    const rules = await getRules(db); const locIdx = await getLocIndex(db);

    // ASN satırları → SKU toplam
    const ln = await db.collection("asn_lines").where("asnId","==", String(asnId)).get();
    const need = new Map<string, number>();
    for (const d of ln.docs){
        const r:any = d.data(); need.set(String(r.sku).toUpperCase(), (need.get(String(r.sku).toUpperCase())||0) + Number(r.qty||0));
    }

    let created = 0;
    for (const [sku, _qty] of need.entries()){
        // RCV’de gerçek bakiye ne kadar?
        const bal = await db.collection("stock_balance").where("sku","==", sku).where("loc","==", String(rcvLoc).toUpperCase()).get();
        const rcvQty = bal.empty ? 0 : Number((bal.docs[0].data() as any).qty||0);
        if (rcvQty<=0) continue;

        const rule = matchRule(rules, sku);
        // PICK adaylarını skorla (kapasite & zone)
        const picks:any[] = [];
        for (const [loc, idx] of locIdx.entries()){
        if (idx.type !== "PICK") continue;
        if (rule?.preferZones?.length && !rule.preferZones.includes(String(idx.zone||""))) continue;
        const load = await calcLocLoad(db, loc);
        picks.push({
            loc, seq: idx.seq||999999,
            freeU: (idx as any).maxUnits==null ? Infinity : Math.max(0, (idx as any).maxUnits - load.units),
            freeW: (idx as any).maxWeight==null? Infinity : Math.max(0, (idx as any).maxWeight - load.weight),
            freeC: (idx as any).maxCube==null  ? Infinity : Math.max(0, (idx as any).maxCube - load.cube),
        });
        }
        picks.sort((a,b)=> (b.freeU - a.freeU) || (a.seq - b.seq));

        // ürün ölçüleri
        const pr = await db.collection("products").doc(sku).get();
        const uW = pr.exists ? Number((pr.data() as any).unitWeight||0) : 0;
        const uC = pr.exists ? Number((pr.data() as any).unitCube||0)   : 0;

        let remain = rcvQty;
        for (const p of picks){
        if (remain<=0) break;
        const byU = p.freeU===Infinity? remain : Math.min(remain, p.freeU);
        const byW = (p.freeW===Infinity||uW===0)? byU : Math.min(byU, Math.floor(p.freeW/uW));
        const byC = (p.freeC===Infinity||uC===0)? byW : Math.min(byW, Math.floor(p.freeC/uC));
        const move = Math.max(0, byC);
        if (!move) continue;

        await db.collection("putaway_tasks").add({
            sku, qty: move, from: String(rcvLoc).toUpperCase(), to: p.loc, status:"pending",
            createdAt: new Date().toISOString(), strategy:"asn_auto"
        });
        remain -= move; created++;
        }
    }

    await db.collection("asn").doc(String(asnId)).set({ status:"closed", closedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge:true });
    return { ok:true, created };
});

type CountPlanItem = { sku:string; loc:string; blind?:boolean }; // guided = blind:false

/** Oturum oluştur (guided veya blind); guided’da SKU/LOC listesi verilir */
export const createCountSession = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (ctx.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
  const { title="Cycle-"+Date.now(), mode="blind", items=[] as CountPlanItem[] } = data||{};
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const sRef = await db.collection("count_sessions").add({ title, mode, status:"open", createdAt: now, by: ctx.auth.uid });

  // Blind: scope → zone veya prefix ile üretmek istersen burada yapabilirsin.
  // Guided: verilen items'tan görev aç.
  const batch = db.batch();
  if (mode==="guided" && Array.isArray(items) && items.length){
    for (const it of items){
      batch.set(db.collection("count_tasks").doc(), {
        sessionId: sRef.id, sku:String(it.sku).toUpperCase(), loc:String(it.loc).toUpperCase(),
        blind: !!it.blind, status:"pending", createdAt: now
      });
    }
  }
  await batch.commit();
  return { ok:true, sessionId: sRef.id };
});

/** Blind moda görev üretici: seçilen zone/loc deseninden görev açar */
export const seedBlindCount = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
  const { sessionId, zone=null, locPrefix=null, limit=100 } = data||{};
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();

  const locSnap = await db.collection("loc_index").get();
  let locs = locSnap.docs.map(d=>d.id.toUpperCase());
  if (zone)      locs = locs.filter(id => String((locSnap.docs.find(x=>x.id.toUpperCase()===id)?.data() as any)?.zone||"")===String(zone));
  if (locPrefix) locs = locs.filter(id => id.startsWith(String(locPrefix).toUpperCase()));
  locs = locs.slice(0, Number(limit));

  const batch = db.batch();
  for (const L of locs){
    batch.set(db.collection("count_tasks").doc(), { sessionId, loc:L, blind:true, status:"pending", createdAt: now });
  }
  await batch.commit();
  return { ok:true, created: locs.length };
});

/** Görevi al / say / tamamla → ledger delta */
export const claimCountTask = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId } = data||{}; if (!taskId) throw new functions.https.HttpsError("invalid-argument","taskId");
  const db = admin.firestore(); const ref = db.collection("count_tasks").doc(taskId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data(); if (t.status!=="pending" || t.assignedTo) throw new functions.https.HttpsError("failed-precondition","not available");
    tx.update(ref, { status:"assigned", assignedTo: ctx.auth!.uid, assignedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { ok:true };
});

export const completeCountTask = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId, counted, sku=null } = data||{};
  const n = Number(counted); if (!taskId || Number.isNaN(n)) throw new functions.https.HttpsError("invalid-argument","args");
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection("count_tasks").doc(taskId);

  await db.runTransaction(async tx=>{
    const s = await tx.get(ref); if (!s.exists) throw new functions.https.HttpsError("not-found","task");
    const t:any = s.data(); if (t.assignedTo !== ctx.auth!.uid) throw new functions.https.HttpsError("permission-denied","not yours");
    const L = String(t.loc).toUpperCase();

    // mevcut qty: guided ise SKU bilinir; blind ise tüm SKU toplamı yerine satır bazlı sayım yapıyoruz.
    let deltaOps: Array<{sku:string; delta:number}> = [];
    if (t.blind){
      // Blind: kullanıcı SKU SKU sayacak; burada counted bir SKU için gönderilir.
      const ssku = String(sku||"").toUpperCase(); if (!ssku) throw new functions.https.HttpsError("invalid-argument","sku required for blind");
      const balKey = `${ssku}__${L}`.toUpperCase();
      const bal = await tx.get(db.collection("stock_balance").doc(balKey));
      const cur = bal.exists ? Number((bal.data() as any).qty||0) : 0;
      deltaOps.push({ sku: ssku, delta: n - cur });
    }else{
      // Guided: tek SKU sayımı
      const ssku = String(t.sku).toUpperCase();
      const balKey = `${ssku}__${L}`.toUpperCase();
      const bal = await tx.get(db.collection("stock_balance").doc(balKey));
      const cur = bal.exists ? Number((bal.data() as any).qty||0) : 0;
      deltaOps.push({ sku: ssku, delta: n - cur });
    }

    for (const d of deltaOps){
      if (d.delta===0) continue;
      tx.set(db.collection("stock_ledger").doc(), { ref:`CC:${taskId}`, source: d.delta>0?"cc_adj_in":"cc_adj_out",
        sku:d.sku, qty:d.delta, loc:L, at: now, by: ctx.auth!.uid });
    }
    tx.update(ref, { status:"done", counted:n, doneAt: now, by: ctx.auth!.uid, sku: sku||t.sku||null });
  });

  return { ok:true };
});

type WOOp = { code:string; name:string; input?:Array<{sku:string; qty:number}>; output?:Array<{sku:string; qty:number}>; center?:string };

export const createWO = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (context.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");

  const { woCode, ops=[] as WOOp[], dueDate=null } = data||{};
  if (!woCode || !Array.isArray(ops) || !ops.length) throw new functions.https.HttpsError("invalid-argument","woCode/ops");

  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const wr = await db.collection("wo").add({ code:String(woCode).toUpperCase(), status:"open", createdAt: now, by: ctx.auth.uid, dueDate: dueDate? new Date(dueDate): null });

  const batch = db.batch();
  let seq=10;
  for (const op of ops){
    batch.set(db.collection("wo_ops").doc(), {
      woId: wr.id, seq: seq, code: op.code, name: op.name, center: op.center||null,
      input: (op.input||[]).map(i=>({ sku:String(i.sku).toUpperCase(), qty:Number(i.qty||0) })),
      output:(op.output||[]).map(o=>({ sku:String(o.sku).toUpperCase(), qty:Number(o.qty||0) })),
      status:"pending", createdAt: now
    });
    seq+=10;
  }
  await batch.commit();
  return { ok:true, woId: wr.id };
});

/** Issue: RESERVE → WIP:OP{seq} */
export const issueToOp = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { opId, items=[] } = data||{}; // [{sku, qty, fromLoc?}]
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const op = await db.collection("wo_ops").doc(String(opId)).get();
  if (!op.exists) throw new functions.https.HttpsError("not-found","op");
  const opp:any = op.data(); const wipLoc = `WIP:${opp.woId}:${opp.seq}`;

  const batch = db.batch();
  for (const it of items){
    const sku = String(it.sku).toUpperCase(); const qty = Number(it.qty||0); if (qty<=0) continue;
    const from = (it.fromLoc? String(it.fromLoc): "RESERVE").toUpperCase();
    batch.set(db.collection("stock_ledger").doc(), { ref:`WOISSUE:${opp.woId}:${opp.seq}`, source:"wo_issue_out", sku, qty:-qty, loc: from, at: now, by: ctx.auth!.uid });
    batch.set(db.collection("stock_ledger").doc(), { ref:`WOISSUE:${opp.woId}:${opp.seq}`, source:"wo_issue_in",  sku, qty:+qty, loc: wipLoc, at: now, by: ctx.auth!.uid });
    batch.set(db.collection("wo_mat").doc(), { opId: op.id, sku, qty, from, wipLoc, at: now, by: ctx.auth!.uid });
  }
  await batch.commit();
  return { ok:true, wipLoc };
});

/** Operasyon tamamlama: WIP:OP → OUTPUT (yarı mamul/mamul) */
export const completeOp = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { opId, yields=[] } = data||{}; // [{sku, qty, toLoc?}]
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();
  const op = await db.collection("wo_ops").doc(String(opId)).get();
  if (!op.exists) throw new functions.https.HttpsError("not-found","op");
  const opp:any = op.data(); const wipLoc = `WIP:${opp.woId}:${opp.seq}`;

  const batch = db.batch();
  for (const y of yields){
    const sku = String(y.sku).toUpperCase(); const qty = Number(y.qty||0); if (qty<=0) continue;
    const to = (y.toLoc? String(y.toLoc): "RESERVE").toUpperCase();
    // WIP tüketimi (output ile proporsiyonlu basit yaklaşım): input satır toplamının eşdeğeri kadar düşebilir veya ayrı tuşla WIP clear yapılabilir.
    batch.set(db.collection("stock_ledger").doc(), { ref:`WOCOMP:${opp.woId}:${opp.seq}`, source:"wo_wip_consume", sku, qty:-qty, loc: wipLoc, at: now, by: ctx.auth!.uid });
    batch.set(db.collection("stock_ledger").doc(), { ref:`WOCOMP:${opp.woId}:${opp.seq}`, source:"wo_output",       sku, qty:+qty, loc: to,     at: now, by: ctx.auth!.uid });
  }
  batch.set(db.collection("wo_ops").doc(op.id), { status:"done", doneAt: now, by: ctx.auth!.uid }, { merge:true });

  // Eğer tüm ops done ise WO kapat
  const others = await db.collection("wo_ops").where("woId","==", opp.woId).where("status","in",["pending","running"]).get();
  if (others.empty){
    batch.set(db.collection("wo").doc(opp.woId), { status:"closed", closedAt: now }, { merge:true });
  }
  await batch.commit();
  return { ok:true };
});


/** DOC alarmı: PICK DOC<3 olan SKU'lar için alarm bayrağı */
export const cronDocAlarm = functions.pubsub
  .schedule("every 1 hours").timeZone("Europe/Istanbul")
  .onRun(async (_)=>{
    const db = admin.firestore();
    const from = new Date(Date.now() - 7*86400000);
    const led7 = await db.collection("stock_ledger").where("at", ">=", admin.firestore.Timestamp.fromDate(from)).get();

    const shipCount = new Map<string, number>();
    led7.forEach(d=>{ const r:any=d.data(); if (String(r.source).startsWith("ship")) shipCount.set(r.sku, (shipCount.get(r.sku)||0) + Math.abs(Number(r.qty||0))); });

    const pickBal = new Map<string, number>();
    const bal = await db.collection("stock_balance").get();
    bal.forEach(b=>{ const r:any=b.data(); if (String(r.loc).toUpperCase().includes("PICK")) pickBal.set(r.sku, (pickBal.get(r.sku)||0) + Number(r.qty||0)); });

    const alerts:any[] = [];
    for (const [sku, shipped] of shipCount.entries()){
      const daily = shipped/7; if (daily<=0) continue;
      const pick = pickBal.get(sku)||0;
      const doc = pick/daily;
      if (doc<3) alerts.push({ sku, doc, pick, daily });
    }
    // org_settings/main → alarms.doc = list
    await db.collection("org_settings").doc("main").set({ alarms:{ doc: alerts } }, { merge:true });
    return null;
  });

/** Replenish otomatik görev: DOC<target için top-up putaway veya replen task üret */
export const cronReplenish = functions.pubsub
  .schedule("every 2 hours").timeZone("Europe/Istanbul")
  .onRun(async (_)=>{
    const db = admin.firestore();
    const cfg = await db.collection("org_settings").doc("main").get();
    const target = (cfg.exists? ((cfg.data() as any).replen?.targetDoc || 5) : 5);

    // basit: alarms.doc’taki listeden beslen
    const alarms = ((cfg.exists? ((cfg.data() as any).alarms?.doc) : [])||[]) as Array<any>;
    for (const a of alarms){
      const sku = a.sku;
      // RESERVE→PICK replenish
      // Not: slotting/loc kapasitesini daha önce yazdık — burada miktarı seçiyoruz.
      const need = Math.max(0, Math.ceil(target*a.daily) - (a.pick||0));
      if (need<=0) continue;
      // uygun PICK lokasyon bul (en yüksek free)
      // … basit yaklaşım: mevcut putaway generator ile aynı skorlamayı re-use etmeyi tercih edebilirsin …
      await db.collection("replen_tasks").add({
        sku, qty: need, from:"RESERVE", to:"PICK-AUTO", status:"pending",
        createdAt: new Date().toISOString(), strategy:"doc_topup"
      });
    }
    return null;
  });

/** Temizlik: done/closed tasks >30gün sil (soft-delete bayrağı) */
export const cronCleanup = functions.pubsub
  .schedule("every 24 hours").timeZone("Europe/Istanbul")
  .onRun(async (_)=>{
    const db = admin.firestore();
    const ago = new Date(Date.now() - 30*86400000);
    const sets = ["putaway_tasks","qc_tasks","replen_tasks","packages","shipments"];
    for (const col of sets){
      const snap = await db.collection(col).where("closedAt", "<=", admin.firestore.Timestamp.fromDate(ago)).get();
      const batch = db.batch();
      snap.forEach(d=> batch.set(d.ref, { deleted:true }, { merge:true }));
      await batch.commit();
    }
    return null;
  });


const AUDIT_COLS = ["stock_ledger","putaway_tasks","replen_tasks","packages","shipments","wo","wo_ops","qc_tasks","asn","asn_lines"];

export const onAnyWriteAudit = functions.firestore
  .document("{colId}/{docId}")
  .onWrite(async (chg, ctx)=>{
    const col = ctx.params.colId as string;
    if (!AUDIT_COLS.includes(col)) return;
    const db = admin.firestore();
    const after = chg.after.exists ? chg.after.data() : null;
    const before = chg.before.exists? chg.before.data(): null;
    await db.collection("audit_log").add({
      ts: admin.firestore.FieldValue.serverTimestamp(),
      col, id: ctx.params.docId, after, before,
      type: !before? "create": !after? "delete":"update"
    });
  });

/** CONT:ID stok görünümü (sku, qty, bulunduğu lokasyonlar) */
export const containerInventory = functions.https.onCall(async (data, context)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { containerId } = data||{};
  if (!containerId) throw new functions.https.HttpsError("invalid-argument","containerId");
  const db = admin.firestore();
  const cid = String(containerId).toUpperCase();

  // container_balance'tan mevcut kırılım
  const snap = await db.collection("container_balance").where("containerId","==", cid).get();
  const rows = snap.docs.map(d=>d.data());
  // son lokasyon (index)
  const idx = await db.collection("container_index").doc(cid).get();
  const lastLoc = idx.exists ? (idx.data() as any).lastLoc : null;

  return { ok:true, lastLoc, items: rows }; // items: [{containerId, sku, loc, qty}]
});

export const onUserCreateSetRole = functions.auth.user().onCreate(async (u)=>{
  // IdP’den gelen custom claims (SAML attribute) Firebase tarafında doğrudan gelmez; 
  // ilk login’de backend API’n üzerinden IdP profilini sorgulayıp eşleyebilirsin.
  // Basit kural: e-posta domainine göre role.
  const role = u.email?.endsWith("@company.com")? "supervisor" : "operator";
  await admin.auth().setCustomUserClaims(u.uid, { role });
});

export const onLedgerAggDaily = functions.firestore
  .document("stock_ledger/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data();
    const db = admin.firestore();
    const d = (r.at?.toDate?.() || new Date());
    const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString().slice(0,10); // YYYY-MM-DD

    // SKU toplam (günlük hareket)
    const keySku = `${day}__${String(r.sku).toUpperCase()}`;
    const refSku = db.collection("agg_daily_sku").doc(keySku);
    await db.runTransaction(async tx=>{
      const s = await tx.get(refSku);
      const cur = s.exists ? (s.data() as any) : { moves:0, shipped:0, picked:0, qty:0 };
      const moves = cur.moves + 1;
      const shipped = cur.shipped + (String(r.source).startsWith("ship")? Math.abs(Number(r.qty||0)) : 0);
      const picked  = cur.picked  + (String(r.source).startsWith("pick")? Math.abs(Number(r.qty||0)) : 0);
      const qty     = cur.qty     + Number(r.qty||0);
      tx.set(refSku, { day, sku: r.sku, moves, shipped, picked, qty }, { merge:true });
    });

    // LOC toplam (günlük net)
    const keyLoc = `${day}__${String(r.loc).toUpperCase()}`;
    const refLoc = db.collection("agg_daily_loc").doc(keyLoc);
    await db.runTransaction(async tx=>{
      const s = await tx.get(refLoc);
      const cur = s.exists ? (s.data() as any) : { moves:0, delta:0 };
      tx.set(refLoc, { day, loc:r.loc, moves:cur.moves+1, delta: cur.delta + Number(r.qty||0) }, { merge:true });
    });
  });

type WaveFilter = { customer?:string|null; dueBefore?:string|null; maxLines?:number|null; zone?:string|null };

export const buildWave = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (ctx.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");

  const { filter={} as WaveFilter } = data||{};
  const db = admin.firestore(); const now = admin.firestore.FieldValue.serverTimestamp();

  // 1) Sevk bekleyen sipariş satırları (ör: plans veya open SO document’in)
  const so = await db.collection("plans").where("docType","==","SO").get();
  const lines:{planId:string; sku:string; qty:number; customer?:string|null; due?:Date|null}[] = [];
  so.docs.forEach(d=>{
    const p:any=d.data();
    (p.lines||[]).forEach((l:any)=> lines.push({ planId:d.id, sku:String(l.sku).toUpperCase(), qty:Number(l.qty||0), customer:p.customer||null, due: p.promisedDate?.toDate?.()||null }));
  });

  // 2) Filtre uygula
  const dueCut = filter.dueBefore? new Date(filter.dueBefore): null;
  let cand = lines.filter(l=>{
    if (filter.customer && l.customer!==filter.customer) return false;
    if (dueCut && l.due && l.due>dueCut) return false;
    return l.qty>0;
  });
  if (filter.maxLines) cand = cand.slice(0, filter.maxLines);

  // 3) Slotting önerisi: PICK lokasyonları ve stok uygunluğu
  const locIdxSnap = await db.collection("loc_index").get();
  const pickLocs = locIdxSnap.docs.map(d=>({ id:d.id.toUpperCase(), ...(d.data() as any) })).filter(x=>x.type==="PICK");
  const balSnap = await db.collection("stock_balance").get();
  const balBySkuLoc = new Map<string,number>();
  balSnap.docs.forEach(b=>{
    const r:any=b.data();
    balBySkuLoc.set(`${r.sku}__${r.loc}`.toUpperCase(), Number(r.qty||0));
  });

  const waveRef = await db.collection("waves").add({ status:"open", createdAt: now, by: ctx.auth!.uid });
  let created=0;

  // 4) Her SO satırı için uygun PICK slotunda görev aç
  for (const l of cand){
    // zone tercihliyse filtrele
    const slots = pickLocs.filter(p=> !filter.zone || (String(p.zone||"")===String(filter.zone)));
    // en çok stok olan slotu seç
    let best:{loc:string; have:number}|null=null;
    for (const s of slots){
      const have = balBySkuLoc.get(`${l.sku}__${s.id}`) || 0;
      if (have>0 && (!best || have>best.have)) best={loc:s.id, have};
    }
    if (!best) continue;
    const qty = Math.min(l.qty, best.have);
    await db.collection("pick_tasks").add({
      waveId: waveRef.id, planId:l.planId, sku:l.sku, qty, from: best.loc, to:"STAGE", status:"pending",
      createdAt: now, strategy:"wave"
    });
    created++;
  }

  return { ok:true, waveId: waveRef.id, tasks: created };
});

export const reportAnomalies = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { days=30, z=2.0 } = data||{};
  const db = admin.firestore();
  const from = new Date(Date.now() - (days+1)*86400000);
  const snap = await db.collection("agg_daily_sku").where("day",">=", from.toISOString().slice(0,10)).get();

  const bySku = new Map<string, Array<{day:string, shipped:number}>>();
  snap.docs.forEach(d=>{ const r:any=d.data(); const arr = bySku.get(r.sku)||[]; arr.push({ day:r.day, shipped:Number(r.shipped||0) }); bySku.set(r.sku, arr); });
  const today = new Date().toISOString().slice(0,10);

  const rows:any[]=[];
  for (const [sku, arr] of bySku.entries()){
    const hist = arr.filter(a=>a.day!==today).map(a=>a.shipped);
    if (hist.length<7) continue; // yeter veri yok
    const mu = hist.reduce((a,c)=>a+c,0)/hist.length;
    const sd = Math.sqrt(hist.reduce((a,c)=>a+Math.pow(c-mu,2),0)/(hist.length-1)) || 0;
    const todayRow = arr.find(a=>a.day===today); const v = todayRow? todayRow.shipped : 0;
    const zscr = sd===0 ? 0 : (v-mu)/sd;
    if (Math.abs(zscr) >= z){
      rows.push({ sku, today:v, avg:mu, std:sd, z:zscr, trend: zscr>0? "spike":"drop" });
    }
  }
  rows.sort((a,b)=> Math.abs(b.z)-Math.abs(a.z));
  return { ok:true, rows };
});

function toks(s:string){ return (s||"").toUpperCase().replace(/[^A-Z0-9\- ]/g," ").split(/\s+/).filter(Boolean); }

export const onIndexProducts = functions.firestore
    .document("products/{id}")
    .onWrite(async (chg)=>{
    const d:any = chg.after.exists ? chg.after.data() : null;
    const db = admin.firestore(); const id = chg.after.id;
    if (!d){ await db.collection("search_index").doc(`product:${id}`).delete(); return; }
    const terms = Array.from(new Set([...toks(id), ...toks(d.name||""), ...toks(d.barcode||""), ...toks(d.sku||"")]));
    await db.collection("search_index").doc(`product:${id}`).set({ kind:"product", ref:id, terms, name:d.name||id });
});

export const onIndexLocs = functions.firestore
    .document("loc_index/{id}")
    .onWrite(async (chg)=>{
    const d:any = chg.after.exists ? chg.after.data() : null;
    const db = admin.firestore(); const id = chg.after.id;
    if (!d){ await db.collection("search_index").doc(`loc:${id}`).delete(); return; }
    const terms = Array.from(new Set([...toks(id), ...toks(d.zone||""), ...toks(`${d.aisle||""}-${d.bay||""}-${d.level||""}`)]));
    await db.collection("search_index").doc(`loc:${id}`).set({ kind:"loc", ref:id, terms, name:id });
});

export const onIndexPallets = functions.firestore
    .document("pallets/{id}")
    .onWrite(async (chg)=>{
    const d:any = chg.after.exists ? chg.after.data() : null;
    const db = admin.firestore(); const id = chg.after.id;
    if (!d){ await db.collection("search_index").doc(`pallet:${id}`).delete(); return; }
    const terms = Array.from(new Set([...toks(id), ...toks(d.asnId||""), ...toks(d.loc||"")]));
    await db.collection("search_index").doc(`pallet:${id}`).set({ kind:"pallet", ref:id, terms, name:id });
});

export const alertsHourly = functions.pubsub.schedule("every 60 minutes").onRun(async ()=>{
    const db=admin.firestore();
    const cfg:any = (await db.collection("org_settings").doc("main").get()).data()||{};
    const A = cfg.alerts||{};
  
    const outs:any[]=[];
  
    // 1) Low stock — stock_balance'da qty <= threshold
    const low = await db.collection("stock_balance").where("qty","<=", Number(A.lowStockQty||0)).limit(50).get();
    if (!low.empty) outs.push({ type:"low_stock", rows: low.docs.map(d=>d.data()) });
  
    // 2) Dock randevusu geç kalanlar
    const now = Date.now();
    const ap = await db.collection("appointments").where("status","==","scheduled").limit(100).get();
    const late = ap.docs.filter(x=> now - new Date((x.data() as any).from).getTime() > (Number(A.dockLateMins||20)*60000));
    if (late.length) outs.push({ type:"dock_late", rows: late.map(d=>d.data()) });
  
    // 3) Offline kuyruk/backlog (uydurma sayaç: _ops.queue)
    const q = await db.collection("_ops").doc("queue").get();
    const backlog = (q.exists && Number((q.data() as any).size||0) > Number(A.queueBacklog||50));
    if (backlog) outs.push({ type:"queue_backlog", size:(q.data() as any).size });
  
    // 4) EOD kapanmadı (günlük 21:00 local)
    const day = new Date().toISOString().slice(0,10);
    const eod = await db.collection("eod").doc(day).get();
    const hr = new Date().getHours();
    if (!eod.exists && hr >= Number(A.eodUnclosedHour||21)) outs.push({ type:"eod_unclosed", day });
  
    if (!outs.length) return null;
  
    // Kayıt + bildirim
    await db.collection("alerts").add({ at: new Date().toISOString(), outs });
    if (A.webhookUrl){
      try{ await fetch(A.webhookUrl, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ outs }) }); }catch{}
    }
    if (A.email){
      // basit mail: SendGrid vb. ile entegrasyon yerine webhook’a bırakıyoruz; istersen burada SG ekleriz
    }
    return null;
  });

export const onMismatchAlert = functions.firestore
  .document("cc_discrepancies/{id}")
  .onCreate(async (snap)=>{
    const db=admin.firestore();
    const r:any=snap.data();
    await db.collection("alerts").add({ at:new Date().toISOString(), outs:[{ type:"cc_mismatch", row:r }] });
  });

export const exportDaily = functions.pubsub.schedule("every day 01:10").onRun(async ()=>{
  const bucket = process.env.GCS_BUCKET!;
  const dataset = process.env.BQ_DATASET!;
  const day = dayStr();
  const prefix = `daily/${day}/`;

  // 1) Koleksiyonları NDJSON olarak GCS’ye yaz
  const cols = ["stock_ledger","stock_balance","pick_tasks","putaway_tasks","appointments","packages","package_lines","cc_discrepancies","audit_logs"];
  for (const col of cols){
    const s = await db.collection(col).get();
    const file = gcs.bucket(bucket).file(`${prefix}${col}.ndjson`);
    const ws = file.createWriteStream({ contentType: "application/x-ndjson" });
    for (const d of s.docs){ ws.write(JSON.stringify({ id:d.id, ...d.data() })+"\n"); }
    await new Promise(res=> ws.end(res));
  }

  // 2) BQ load (auto-detect schema)
  for (const col of cols){
    const uri = `gs://${bucket}/${prefix}${col}.ndjson`;
    await bq.dataset(dataset).table(col).load(uri, {
      sourceFormat: "NEWLINE_DELIMITED_JSON",
      autodetect: true, writeDisposition: "WRITE_APPEND"
    });
  }
  await db.collection("_ops").add({ at:new Date().toISOString(), label:"exportDaily", day });
  return null;
});

export const cronExportLedgerToBQ = functions.pubsub
  .schedule("every 1 hours").timeZone("Europe/Istanbul")
  .onRun(async ()=>{
    const {BigQuery} = await import("@google-cloud/bigquery");
    const bq = new BigQuery();
    const dataset = process.env.BQ_DATASET || "wms";
    const table = "stock_ledger";

    // Son 1 saatte yazılanlar
    const since = new Date(Date.now()-3600_000);
    const db = admin.firestore();
    const qs = await db.collection("stock_ledger").where("at", ">=", admin.firestore.Timestamp.fromDate(since)).get();

    const rows = qs.docs.map(d=>{
      const r:any=d.data();
      return {
        id: d.id, ref: r.ref||null, source:r.source||null,
        siteId: r.siteId||"MAIN", owner:r.owner||"OWN", ownerRef:r.ownerRef||null,
        sku:r.sku, qty:Number(r.qty||0), loc:r.loc,
        at: r.at?.toDate?.()?.toISOString() || new Date().toISOString(),
        by: r.by||null
      };
    });

    if (rows.length){
      await bq.dataset(dataset).table(table).insert(rows, { ignoreUnknownValues:true, skipInvalidRows:true });
    }
    return null;
  });

export const cronDashSnapshot = functions.pubsub.schedule("every 5 minutes").timeZone("Europe/Istanbul").onRun(async ()=>{
  const db = admin.firestore();
  // agg_daily_* üzerinden hızlı hesap
  const day = new Date().toISOString().slice(0,10);
  const snap = await db.collection("agg_daily_sku").where("day","==", day).get();
  let moves=0, ships=0, picks=0; snap.forEach(d=>{ const r:any=d.data(); moves+=r.moves; ships+=r.shipped; picks+=r.picked; });
  await db.collection("dash_snapshot").doc("today").set({ at: new Date().toISOString(), moves, ships, picks }, { merge:true });
});

type PickTask = { id:string; sku:string; qty:number; from:string; to:string };
type Geo = { zone?:string; aisle?:number; bay?:number; level?:number; seq?:number };

function scoreLoc(a:Geo){ // seq yoksa üret
  if (a.seq!=null) return a.seq!;
  const aisle = a.aisle ?? 9999, bay = a.bay ?? 9999, level = a.level ?? 0;
  return aisle*10000 + bay*10 + level; // basit sıralama
}

/** Wave'i çalıştır: pick_tasks → toplu rotalar (clustered) */
export const runWave = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const role = (ctx.auth.token as any)?.role || "user";
  if (!["admin","supervisor"].includes(role)) throw new functions.https.HttpsError("permission-denied","role");
  const { waveId, clusterSize=20, maxBatchLines=8 } = data||{};
  if (!waveId) throw new functions.https.HttpsError("invalid-argument","waveId");

  const db = admin.firestore();
  const wave = await db.collection("waves").doc(String(waveId)).get();
  if (!wave.exists) throw new functions.https.HttpsError("not-found","wave");

  const ts = await db.collection("pick_tasks").where("waveId","==", wave.id).where("status","==","pending").get();
  if (ts.empty) return { ok:true, batches:0 };

  // loc meta
  const lidx = await db.collection("loc_index").get();
  const meta = new Map<string,Geo>();
  lidx.docs.forEach(d=> meta.set(d.id.toUpperCase(), d.data() as any));

  // 1) Görevleri lokasyon sırasına göre sırala
  const tasks: PickTask[] = ts.docs.map(d=>({ id:d.id, ...(d.data() as any) }));
  tasks.sort((a,b)=> scoreLoc(meta.get(a.from.toUpperCase())||{}) - scoreLoc(meta.get(b.from.toUpperCase())||{}));

  // 2) Kümeleme: corridor/zone kırmadan sabit uzunlukta “rota parçası”
  const batches: string[][] = [];
  for (let i=0;i<tasks.length;i+=clusterSize){
    const slice = tasks.slice(i, i+clusterSize);
    // alt-batch'lere böl (taşıma/ara istasyon sınırı için)
    for (let j=0;j<slice.length;j+=maxBatchLines){
      batches.push(slice.slice(j, j+maxBatchLines).map(t=>t.id));
    }
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();
  let n=0;
  for (const lines of batches){
    const pb = await db.collection("pick_batches").add({ waveId:wave.id, status:"open", createdAt: now, by: ctx.auth!.uid, lines: lines.length });
    for (const id of lines){
      batch.set(db.collection("pick_tasks").doc(id), { batchId: pb.id, status:"batched", batchedAt: now }, { merge:true });
      n++;
    }
  }
  await batch.commit();
  return { ok:true, batches: batches.length, tasks:n };
});


export const consumeConsign = functions.https.onCall(async (data, ctx)=>{
  if (!context.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { siteId="MAIN", sku, qty, loc="RESERVE", ownerRef } = data||{};
  await db.collection("stock_ledger").add({
    ref:`CONSUME:${Date.now()}`, source:"consign_usage",
    siteId, owner:"CONSIGN", ownerRef, sku:String(sku).toUpperCase(), qty:-Math.abs(Number(qty||0)),
    loc:String(loc).toUpperCase(), at: admin.firestore.FieldValue.serverTimestamp(), by: ctx.auth!.uid
  });
  return { ok:true };
});

export const cronSLO = functions.pubsub.schedule("every 15 minutes").timeZone("Europe/Istanbul").onRun(async ()=>{
  const db = admin.firestore();
  const cfg = (await db.collection("org_settings").doc("main").get()).data() as any;
  const now = Date.now(); const win = (cfg?.slo?.putaway?.windowDays||7)*86400000;
  const since = new Date(now - win);

  // örnek: putaway_tasks için SLA sapma oranı
  const pa = await db.collection("putaway_tasks").where("createdAt", ">=", since.toISOString()).get();
  let ok=0, total=0;
  const targetMs = (cfg?.slo?.putaway?.targetMins||60)*60000;
  pa.forEach(d=>{
    const r:any=d.data(); if (!r.doneAt) return;
    const dur = new Date(r.doneAt).getTime() - new Date(r.createdAt).getTime();
    total++; if (dur<=targetMs) ok++;
  });
  const rate = total? ok/total : 1;
  await db.collection("slo_rollup").doc("putaway").set({ rate, total, ok, at:new Date().toISOString() }, { merge:true });

  // alarm eşiği (ör: %95 altı)
  if (rate<0.95){
    await db.collection("alerts").add({ type:"SLO", key:"putaway", rate, at:new Date().toISOString() });
    // burada e-posta/SMS/Slack webhook entegrasyonu yapılır (opsiyonel)
  }
  return null;
});

export const ccSubmitA = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sessionId, loc, sku, qty } = data||{};
  const db=admin.firestore(); const now=admin.firestore.FieldValue.serverTimestamp();

  // sistem miktarı (özet tablosundan)
  const sys = await db.collection("stock_balance")
    .where("sku","==", String(sku).toUpperCase())
    .where("loc","==", String(loc).toUpperCase()).limit(1).get();
  const sysQty = sys.empty? 0 : Number((sys.docs[0].data() as any).qty||0);

  const ref = await db.collection("cc_entries").add({
    sessionId, loc: String(loc).toUpperCase(), sku: String(sku).toUpperCase(),
    sysQty, countA: Number(qty||0), countedBy: ctx.auth.uid, status:"counted", createdAt: now
  });
  return { ok:true, entryId: ref.id, sysQty };
});

export const ccVerifyB = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { entryId, qtyB } = data||{}; const db=admin.firestore();
  const e = await db.collection("cc_entries").doc(entryId).get(); if(!e.exists) throw new functions.https.HttpsError("not-found","entry");
  const r:any=e.data(); if (r.countedBy===ctx.auth.uid) throw new functions.https.HttpsError("failed-precondition","same operator");

  const countB = Number(qtyB||0);
  const agree = countB===Number(r.countA);
  const diff = countB - Number(r.sysQty||0);

  await db.runTransaction(async tx=>{
    tx.update(e.ref, { countB, verifiedBy: ctx.auth!.uid, diff, status: agree? "verified":"mismatch" });
    if (!agree){
      const dref = db.collection("cc_discrepancies").doc();
      tx.set(dref, { sessionId: r.sessionId, loc: r.loc, sku: r.sku, sysQty: r.sysQty, countA: r.countA, countB, diff, resolved:false, at: new Date().toISOString() });
    }
  });
  return { ok:true, agree, diff };
});

export const ccAutoAdjust = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { discrepancyId } = data||{};
  const db=admin.firestore();
  const d = await db.collection("cc_discrepancies").doc(discrepancyId).get();
  if(!d.exists) throw new functions.https.HttpsError("not-found","disc");
  const r:any = d.data(); if (r.resolved) return { ok:true, already:true };

  const diff = Number(r.diff||0); if (!diff) return { ok:true, zero:true };
  const now = admin.firestore.FieldValue.serverTimestamp();

  await db.runTransaction(async tx=>{
    // stok düzeltme ledger
    const ref = db.collection("stock_ledger").doc();
    tx.set(ref, {
      ref:`CCADJ:${d.id}`, source:"cc_adj", siteId:r.siteId||"MAIN",
      sku:r.sku, qty: diff, loc:r.loc, at: now, by: ctx.auth!.uid
    });
    // işaretle
    tx.update(d.ref, { resolved:true, resolvedAt: now, adjRef: ref.id });
  });
  return { ok:true, diff };
});

export const palletMerge = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { fromId, toId } = data||{}; if(!fromId || !toId) throw new functions.https.HttpsError("invalid-argument","ids");
  const db=admin.firestore(); const now=admin.firestore.FieldValue.serverTimestamp();

  const fromL = await db.collection("pallet_lines").where("palletId","==",fromId).get();
  if (!fromL.size) return { ok:true, moved:0 };

  const batch = db.batch(); let moved=0;
  // satırları to palete kopyala (aynı sku+lot’a ekle)
  for (const d of fromL.docs){
    const r:any=d.data(); moved += Number(r.qty||0);
    batch.set(db.collection("pallet_lines").doc(), { palletId: toId, sku:r.sku, lot:r.lot||null, qty:r.qty });
  }
  // from paleti kapat
  batch.set(db.collection("pallets").doc(fromId), { status:"closed", closedAt: now }, { merge:true });
  // ledger: fiziksel hareket yok; **envanter sabit**, sadece paketleme değişti → ref amaçlı
  batch.set(db.collection("stock_ledger").doc(), { ref:`PALMERGE:${fromId}->${toId}`, source:"pallet_merge", qty:0, at: now, by: ctx.auth!.uid });
  await batch.commit();
  return { ok:true, moved };
});

export const palletSplit = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { srcId, lines } = data||{}; // [{sku, lot, qty}]
  const db=admin.firestore(); const now=admin.firestore.FieldValue.serverTimestamp();
  if(!Array.isArray(lines) || !lines.length) throw new functions.https.HttpsError("invalid-argument","lines");

  // yeni hedef palet
  const dstId = `PAL-${Date.now().toString().slice(-6)}`;
  await db.collection("pallets").doc(dstId).set({ status:"open", createdAt: now });

  const batch = db.batch();
  for (const L of lines){
    // kaynak paletten düş: negatif satır mantığı yerine basit yaklaşım—”move” ledger ile miktarı taşı
    batch.set(db.collection("pallet_lines").doc(), { palletId: dstId, sku:String(L.sku).toUpperCase(), lot:L.lot||null, qty:Number(L.qty||0) });
    // opsiyonel: src satırlarını azaltmak için ayrıntılı satır seviyesinde yönetim ekleyebilirsin
  }
  batch.set(db.collection("stock_ledger").doc(), { ref:`PALSPLIT:${srcId}->${dstId}`, source:"pallet_split", qty:0, at: now, by: ctx.auth!.uid });
  await batch.commit();
  return { ok:true, dstId };
});

export const palletTransfer = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { palletId, to } = data||{};
  const db=admin.firestore(); const now=admin.firestore.FieldValue.serverTimestamp();

  const lines = await db.collection("pallet_lines").where("palletId","==", palletId).get();
  if (!lines.size) throw new functions.https.HttpsError("failed-precondition","empty pallet");

  // Toplamı ledger’a satır-satır yaz (lotlu izlenebilirlik)
  const batch = db.batch();
  for (const d of lines.docs){
    const r:any=d.data();
    batch.set(db.collection("stock_ledger").doc(), {
      ref:`PALMOVE:${palletId}`, source:"pallet_move",
      sku:r.sku, qty:Number(r.qty||0), loc: to, lot:r.lot||null, at: now, by: ctx.auth!.uid
    });
  }
  batch.set(db.collection("pallets").doc(palletId), { loc: to, movedAt: now }, { merge:true });
  await batch.commit();
  return { ok:true, lines: lines.size };
});

export const suggestPutawayMulti = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, qty, siteId="MAIN", startLoc="STAGE" } = data||{};
  const db=admin.firestore();
  const idx = await db.collection("loc_index").where("siteId","==", siteId).get();
  const L = idx.docs.map(d=>({ id:d.id, ...(d.data() as any)})).filter(x=> x.type!=="PICK" && (x.capQty??0)>0);

  const start = L.find(x=>x.id===startLoc) || {x:0,y:0};
  const d = (a:any,b:any)=> Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0));
  L.sort((a,b)=> d(a,start)-d(b,start));

  let left = Number(qty||0);
  const drops:any[]=[];
  for (const loc of L){
    const free = Math.max(0, Number(loc.capQty||0) - Number(loc.curQty||0));
    if (free<=0) continue;
    const take = Math.min(free, left);
    if (take>0){ drops.push({ to: loc.id, qty: take }); left -= take; }
    if (left<=0) break;
  }
  if (left>0) return { ok:false, reason:"insufficient capacity", left, drops };

  return { ok:true, drops };
});

export const splitPutawayTask = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { taskId } = data||{}; const db=admin.firestore();

  const t = await db.collection("putaway_tasks").doc(taskId).get();
  if(!t.exists) throw new functions.https.HttpsError("not-found","task");
  const r:any = t.data();

  const sug:any = await (await import("firebase-admin")).functions().httpsCallable("suggestPutawayMulti")({ sku:r.sku, qty:r.qty, siteId:r.siteId||"MAIN" }); // pseudo; gerçek çağrıda client'tan getir
  const drops = sug?.data?.drops || []; if(!drops.length) throw new functions.https.HttpsError("failed-precondition","no-split");

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();
  // ana görevi kapat
  batch.update(t.ref, { status:"split", splitAt: now });
  // alt görevler
  for (const d of drops){
    batch.set(db.collection("putaway_tasks").doc(), {
      waveId: r.waveId, sku: r.sku, qty: d.qty, from: r.from, to: d.to, status:"pending", createdAt: now, parent: t.id
    });
  }
  await batch.commit();
  return { ok:true, parts: drops.length };
});

export const estimateWaveEta = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { waveId } = data||{}; if(!waveId) throw new functions.https.HttpsError("invalid-argument","waveId");
  const db = admin.firestore();

  // Son 14 gün tamamlanan pick_tasks -> hız (satır/dk)
  const since = new Date(Date.now()-14*86400000).toISOString();
  const done = await db.collection("pick_tasks").where("status","==","done").where("doneAt",">=", since).get();
  let lines=0, minutes=0;
  done.forEach(d=>{ const r:any=d.data(); lines++; const t = (new Date(r.doneAt).getTime() - new Date(r.batchedAt||r.createdAt).getTime())/60000; minutes += Math.max(t,0.1); });
  const spm = lines? (lines/minutes) : 0.7;         // satır/dakika (fallback 0.7)
  const crew =  Math.max(1, (await db.collection("workers").get()).size || 1);

  // Bu wave’de kalan satır sayısı
  const tasks = await db.collection("pick_tasks").where("waveId","==", waveId).get();
  const pending = tasks.docs.filter(x=>["pending","batched","assigned"].includes((x.data() as any).status)).length;
  const etaMin = Math.ceil( pending / (spm * crew) );

  await db.collection("waves").doc(waveId).set({ etaMin, etaAt: new Date().toISOString(), model:{spm, crew, pending}}, { merge:true });
  return { ok:true, etaMin, spm, crew, pending };
});
    
export const balanceWave = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { waveId } = data||{}; if(!waveId) throw new functions.https.HttpsError("invalid-argument","waveId");
  const db = admin.firestore();

  // 1) Aktif işçiler (mobil runner'a girenler "workers/{uid}" dokümanında active:true)
  const ws = await db.collection("workers").where("active","==", true).get();
  if (!ws.size) throw new functions.https.HttpsError("failed-precondition","no workers");
  const workers:any[] = ws.docs.map(d=>({ uid:d.id, ...(d.data() as any), load:0 }));

  // 2) Atanacak görevler
  const ts = await db.collection("pick_tasks").where("waveId","==",waveId).where("status","in",["pending","batched"]).get();
  if (!ts.size) return { ok:true, assigned:0 };

  // 3) Görevleri zone + seq'e göre sırala (yakın rotalar ardışık kalsın)
  const locs = await db.collection("loc_index").get();
  const meta = new Map<string, any>(); locs.forEach(d=> meta.set(d.id.toUpperCase(), d.data()));
  const tasks = ts.docs.map(d=>({ id:d.id, ...(d.data() as any)}))
    .sort((a,b)=>{
      const A=meta.get(String(a.from).toUpperCase())||{}, B=meta.get(String(b.from).toUpperCase())||{};
      const z = String(A.zone||"") < String(B.zone||"") ? -1 : String(A.zone||"") > String(B.zone||"") ? 1 : 0;
      const sa = A.seq ?? (A.aisle||0)*10000 + (A.bay||0)*10 + (A.level||0);
      const sb = B.seq ?? (B.aisle||0)*10000 + (B.bay||0)*10 + (B.level||0);
      return z || (sa - sb);
    });

  // 4) Atama: önce aynı zone'daki en hafif işçiye ver, yoksa global en hafif
  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch(); let n=0;
  for (const t of tasks){
    const m = meta.get(String(t.from).toUpperCase())||{}; const z = m.zone||null;
    const pool = workers.filter(w=> !z || !w.zone || w.zone===z) || workers;
    pool.sort((a,b)=> (a.load||0)-(b.load||0));
    const pick = pool[0] || workers[0];
    batch.set(db.collection("pick_tasks").doc(t.id), { assignee: pick.uid, status:"assigned", assignedAt: now }, { merge:true });
    pick.load = (pick.load||0) + 1; n++;
  }
  await batch.commit();
  return { ok:true, assigned:n, workers: workers.map(w=>({ uid:w.uid, load:w.load })) };
});
    
    
export const closeEOD = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const db=admin.firestore();
  const day = new Date().toISOString().slice(0,10);

  // Gün içi özet (Firestore'dan hızlı toplama, BQ varsa oradan çek)
  const since = new Date(`${day}T00:00:00Z`).toISOString();
  const led = await db.collection("stock_ledger").where("at",">=", since).get();
  let rcv=0,pick=0,ship=0,qty=0;
  led.forEach(d=>{
    const s=String((d.data() as any).source||"");
    if (s.startsWith("rcv")) rcv++;
    else if (s.startsWith("pick")) pick++;
    else if (s.startsWith("ship")) ship++;
    qty += Math.abs(Number((d.data() as any).qty||0));
  });

  // kilit: EOD marker
  await db.collection("eod").doc(day).set({ day, rcv, pick, ship, qty, closedAt: new Date().toISOString(), by: ctx.auth!.uid });

  // opsiyonel: gün içi açık wave/task’leri kapanmışa çek
  const openWaves = await db.collection("waves").where("status","in",["open","running"]).get();
  const batch=db.batch(); openWaves.forEach(w=> batch.update(w.ref,{ status:"suspended", eod: day }));
  await batch.commit();

  return { ok:true, day, rcv, pick, ship, qty };
});

export const shipWaveCartonize = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { waveId } = data||{}; if(!waveId) throw new functions.https.HttpsError("invalid-argument","waveId");
  const db=admin.firestore();

  // wave satırlarını çek
  const ls = await db.collection("shipment_lines").where("waveId","==", waveId).get();
  const lines = ls.docs.map(d=>({ sku:(d.data() as any).sku, qty:Number((d.data() as any).qty||0) }));
  if(!lines.length) return { ok:false, reason:"no-lines" };

  // 3D cartonization fonksiyonunu daha önce yazmıştık → yeniden kullan
  // const cartonize = httpsCallable<any,any>(getFunctions(), "cartonize3D"); // not: client çağrısı; serverdaysa direkt import et
  // (Server içinden direkt çağırıyorsan: aynı dosyadaki fonksiyonu içe aktar ve çalıştır)
  // Burada basitleşmiş: her SKU qty kadar tekil item kabulüyle packs oluşturduğunu varsayıyoruz

  // yeni shipment
  const now = admin.firestore.FieldValue.serverTimestamp();
  const shipRef = db.collection("shipments").doc();
  await shipRef.set({ waveId, status:"packing", createdAt: now, by: ctx.auth!.uid });

  // basit FFD: her SKU kutuya sığdırılabiliyor kabulüyle her 10 adette bir paket
  const BATCH=10; const batch=db.batch(); let pk=0;
  for(const L of lines){
    let left=L.qty;
    while(left>0){
      const take=Math.min(BATCH,left); pk++;
      const pref = db.collection("packages").doc();
      batch.set(pref,{ shipmentId: shipRef.id, code:`PK-${pk.toString().padStart(3,"0")}`, carton:"C40", kg: take*0.5, status:"packed", createdAt: now });
      batch.set(db.collection("package_lines").doc(),{ packageId: pref.id, sku:L.sku, qty: take });
      left-=take;
    }
  }
  await batch.commit();
  return { ok:true, shipmentId: shipRef.id, packages: pk };
});

export const rcvFromASN = functions.https.onCall(async (data, ctx)=>{
    if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
    await rateLimit(ctx.auth.uid, "rcvFromASN", 120);
    const { asnLineId, recvQty, lot, expiry } = data||{};
    const db = admin.firestore();
  
    const L = await db.collection("asn_lines").doc(String(asnLineId)).get();
    if(!L.exists) throw new functions.https.HttpsError("not-found","asn line");
    const r:any = L.data();
  
    const cfg = (await db.collection("org_settings").doc("main").get()).data() as any || {};
    const A = cfg.asn || {};
    if (A.requireLot && !lot) throw new functions.https.HttpsError("failed-precondition","lot-required");
  
    // tolerans
    const tol = Number(A.qtyTolerancePct||0)/100;
    const left = Number(r.orderedQty||0) - Number(r.receivedQty||0);
    const okMax = Math.ceil((Number(r.orderedQty||0) * (1+tol)));
    if (Number(r.receivedQty||0) + Number(recvQty||0) > okMax)
      throw new functions.https.HttpsError("failed-precondition","qty-over-tolerance");
  
    // son kullanma kontrolü
    if (expiry && A.expiryHorizonDays){
      const ex = new Date(expiry);
      if (ex.getTime() < Date.now() + Number(A.expiryHorizonDays)*86400000)
        throw new functions.https.HttpsError("failed-precondition","expiry-too-soon");
    }
  
    // ledger + asn_line update
    const now = admin.firestore.FieldValue.serverTimestamp();
    await db.runTransaction(async tx=>{
      tx.set(db.collection("stock_ledger").doc(), {
        ref:`ASN:${L.id}`, source:"rcv_asn",
        siteId:r.siteId||"MAIN", sku:r.sku, qty:Number(recvQty||0), loc:r.to||"RCV",
        lot: lot||null, expiry: expiry||null, at: now, by: ctx.auth!.uid
      });
      tx.update(L.ref, { receivedQty: Number(r.receivedQty||0) + Number(recvQty||0), lastRecvAt: now, status:"partial" });
    });
  
    return { ok:true };
  });

export const suggestPutaway = functions.https.onCall(async (data, ctx)=>{
    if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
    const { sku, qty=1, siteId="MAIN" } = data||{};
    const db = admin.firestore();
  
    const cfg = (await db.collection("org_settings").doc("main").get()).data() as any || {};
    const P = cfg.putaway || {};
    const start = P.startLoc || "STAGE";
  
    const prod = (await db.collection("products").doc(String(sku).toUpperCase()).get()).data() as any || {};
    const fragile = !!prod.fragile;
    const tags = prod.tags || []; // örn. ["BOX"]
  
    // lokasyonları çek (PICK olmayan stoklanabilir yerler)
    const locs = await db.collection("loc_index").where("siteId","==",siteId).get();
    const L = locs.docs.map(d=>({ id:d.id, ...(d.data() as any)}))
                       .filter(l=> l.type!=="PICK" && (l.level||1)<=Number(P.maxLevel||3));
  
    // mevcut doluluk (kaba) — stock_balance üzerinden
    const bal = await db.collection("stock_balance").where("siteId","==",siteId).where("sku","==", String(sku).toUpperCase()).get();
    const occ = new Map<string, number>(); bal.forEach(b=>{ const r:any=b.data(); occ.set(r.loc, (occ.get(r.loc)||0) + Number(r.qty||0)); });
  
    const idx = new Map<string, any>(); L.forEach(x=> idx.set(x.id.toUpperCase(), x));
    const stage = idx.get(String(start).toUpperCase()) || {x:0,y:0};
  
    function dist(a:any,b:any){ const dx=(a.x||0)-(b.x||0), dy=(a.y||0)-(b.y||0); return Math.sqrt(dx*dx+dy*dy); }
    function ok(l:any){
      if (fragile && (l.level||1) > Number(P.forbidFragileAbove||1)) return false;
      if (tags?.length){
        const st = new Set(l.allowedTags||[]); if (!tags.some((t:string)=> st.has(t))) return false;
      }
      return true;
    }
  
    const candidates = L.filter(ok).map(l=> ({ ...l, d: dist(stage,l), load: occ.get(l.id)||0 }));
    candidates.sort((a,b)=> a.d - b.d || a.load - b.load);
  
    const best = candidates[0]; if(!best) throw new functions.https.HttpsError("failed-precondition","no-slot");
    return { ok:true, to: best.id, reason: fragile? "fragile-low-level":"nearest-empty" };
});

export const createPutawayTask = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { refType, refId, lines } = data||{}; // lines: [{sku, qty, fromLoc, toLoc?}]
  const db = admin.firestore();
  const now = admin.firestore.FieldValue.serverTimestamp();

  if (!Array.isArray(lines) || !lines.length) {
    throw new functions.https.HttpsError("invalid-argument","lines required");
  }

  const batch = db.batch();
  const waveRef = db.collection("putaway_waves").doc();
  batch.set(waveRef, { refType, refId, status:"open", createdAt: now, by: ctx.auth!.uid });

  for (const L of lines){
    const tRef = db.collection("putaway_tasks").doc();
    batch.set(tRef, {
      waveId: waveRef.id,
      sku: String(L.sku).toUpperCase(),
      qty: Number(L.qty||0),
      from: L.fromLoc || "RCV",
      to: L.toLoc || null,     // boşsa mobilde "Öner" ile doldurur
      status: "pending",
      createdAt: now
    });
  }
  await batch.commit();
  return { ok:true, waveId: waveRef.id, tasks: lines.length };
});

export const fsExportDaily = functions.pubsub.schedule("every day 00:40").onRun(async ()=>{
    const bucket = process.env.GCS_BACKUP_BUCKET!;
    const out = `gs://${bucket}/fs_${new Date().toISOString().slice(0,10)}`;
    await (admin.firestore() as any).exportDocuments(out);
    return null;
});

export const ccCloseSession = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sessionId, requireDouble=true, requireResolved=false, autoAdjust=false, tolerancePct=0, __opId } = data||{};
  if(!sessionId) throw new functions.https.HttpsError("invalid-argument","sessionId");

  const db = admin.firestore();
  // idempotent guard
  const idemRef = db.collection("_idem").doc(__opId || `CCCLOSE:${sessionId}`);
  const idemDoc = await idemRef.get();
  if (idemDoc.exists) return idemDoc.data();

  // oturum ve satırlar
  const ss = await db.collection("cc_sessions").doc(sessionId).get();
  if(!ss.exists) throw new functions.https.HttpsError("not-found","session");
  const S:any = ss.data(); if (S.status==="closed") return { ok:true, already:true };

  const counts = await db.collection("cc_counts").where("sessionId","==", sessionId).get();
  const rows = counts.docs.map(d=>({ id:d.id, ...(d.data() as any) }));

  // A) doğrulama
  const missingB = requireDouble ? rows.filter(r=> (r.countB==null || isNaN(r.countB))).length : 0;
  if (missingB>0) throw new functions.https.HttpsError("failed-precondition",`double-required:${missingB}`);
  // tüm task'lar sayılmış mı?
  const tasks = await db.collection("cc_tasks").where("sessionId","==", sessionId).get();
  const uncounted = tasks.docs.filter(t=> {
    const r = rows.find(x=> x.loc=== (t.data() as any).loc && x.sku === (t.data() as any).sku);
    return !r || (r.countA==null && r.countB==null);
  }).length;
  if (uncounted>0) throw new functions.https.HttpsError("failed-precondition",`uncounted:${uncounted}`);

  // B) fark hesapla + tolerans uygula
  const tol = Math.max(0, Math.min(100, Number(tolerancePct)))/100;
  type MRow = { id:string; loc:string; sku:string; sysQty:number; count:number; diff:number; resolved:boolean };
  const mismatches:MRow[] = [];
  for (const r of rows){
    const counted = (r.countB!=null ? Number(r.countB) : Number(r.countA||0));
    const sys = Number(r.sysQty||0);
    let diff = counted - sys;
    // tolerans: oransal (sys 0 ise mutlak 1)
    const allow = sys===0 ? 1 : Math.round(sys*tol);
    if (Math.abs(diff) <= allow) diff = 0;
    if (diff!==0){
      mismatches.push({
        id: r.id, loc: r.loc, sku: r.sku, sysQty: sys, count: counted, diff,
        resolved: !!r.resolved
      });
    }
  }

  if (requireResolved){
    const open = mismatches.filter(m=> !m.resolved).length;
    if (open>0) throw new functions.https.HttpsError("failed-precondition",`unresolved:${open}`);
  }

  // C) otomatik telafi (cc_adj) — satır satır
  let adjCount = 0;
  if (autoAdjust){
    await db.runTransaction(async tx=>{
      for (const m of mismatches){
        // tolerans sonrası hala diff varsa ve çözülmemişse ledger'a düş
        if (m.diff===0) continue;
        adjCount++;
        const ref = db.collection("stock_ledger").doc();
        tx.set(ref, {
          ref:`CCADJ:${sessionId}:${m.id}`, source:"cc_adj",
          siteId: S.siteId || "MAIN", sku: m.sku, qty: m.diff, loc: m.loc,
          at: admin.firestore.FieldValue.serverTimestamp(), by: ctx.auth!.uid, __opId: `CCADJ:${sessionId}:${m.id}`
        });
        // mismatch'ı kapat işaretle
        const dref = db.collection("cc_discrepancies").doc(m.id);
        tx.set(dref, { resolved:true, resolvedAt: admin.firestore.FieldValue.serverTimestamp(), adjRef: ref.id }, { merge:true });
      }
    });
  }

  // D) oturumu kapat + özet
  const summary = {
    total: rows.length,
    mismatches: mismatches.length,
    adjusted: adjCount,
    tolerancePct: Number(tolerancePct)
  };
  await db.collection("cc_sessions").doc(sessionId).set({
    status:"closed", closedAt: admin.firestore.FieldValue.serverTimestamp(),
    closedBy: ctx.auth!.uid, summary
  }, { merge:true });

  const result = { ok:true, sessionId, summary };
  await idemRef.set(result, { merge:true });
  return result;
});

export const ccCreateSealToken = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sessionId } = data||{};
  if(!sessionId) throw new functions.https.HttpsError("invalid-argument","sessionId");
  const db = admin.firestore();
  const code = Math.floor(100000 + Math.random()*900000).toString(); // 6 digit
  const exp = Date.now() + 10*60*1000;
  const ref = db.collection("cc_seal_tokens").doc(code);
  await ref.set({ sessionId, code, exp, used:false, by: ctx.auth.uid, at: admin.firestore.FieldValue.serverTimestamp() });
  return { ok:true, code, exp };
});

export const ccVerifySealToken = functions.https.onCall(async (data, ctx)=>{
  if(!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { code } = data||{};
  if(!code) throw new functions.https.HttpsError("invalid-argument","code");
  const db = admin.firestore();
  const t = await db.collection("cc_seal_tokens").doc(String(code)).get();
  if(!t.exists) throw new functions.https.HttpsError("not-found","token");
  const R:any = t.data();
  if (R.used) throw new functions.https.HttpsError("failed-precondition","used");
  if (Date.now() > Number(R.exp)) throw new functions.https.HttpsError("deadline-exceeded","expired");

  // Session'ı mühürle (kapanmışsa tekrar yazmaz)
  const sref = db.collection("cc_sessions").doc(R.sessionId);
  await db.runTransaction(async tx=>{
    const s = await tx.get(sref); if(!s.exists) throw new functions.https.HttpsError("not-found","session");
    const S:any=s.data();
    tx.update(sref, { sealed:true, sealedAt: admin.firestore.FieldValue.serverTimestamp(), sealedBy: ctx.auth!.uid, status: S.status||"closed" });
    tx.update(t.ref, { used:true, usedAt: admin.firestore.FieldValue.serverTimestamp(), usedBy: ctx.auth!.uid });
  });
  return { ok:true, sessionId: R.sessionId };
});

export const taskAck = functions.https.onCall(async (data,ctx)=>{
    const { taskId, forkId } = data;
    if (!taskId || !forkId) throw new functions.https.HttpsError("invalid-argument", "taskId and forkId required");

    const db = admin.firestore();
    await db.collection("dispatch").doc(taskId).set({ status:"in_progress", forkId }, { merge:true });
    return { ok: true };
});


export { 
  addPoints,
  onCollisionAlert,
  notifyNext,
  finalizeManifest, 
  saveTrainingProgress, 
  awardBadge, 
  exportTrainingDaily,
  pushManifestToERP, 
  retryERP,
  requeueManifestPrints,
  verifyShipmentWithCarrier,
  bulkPrintManifest,
  onLoginAudit,
  onWorkOrderComplete,
  startStep,
  completeStep,
  nightlyReslot,
  suggestSlots,
  onNewTask,
  rebalanceForks,
  watchTasks,
  onTelemetryWrite,
  onDispatchWrite,
  onTelemetryIncident,
  guardChecklistOnAssign,
  onViolationInc,
  nightlyTrainingFlags,
  onChecklistComplete,
  checklistDailySummary,
  onViolationRecent,
  generateDailyForkliftReport,
  pingMissingChecklists,
  materializeNextYearHolidays,
  releaseQueuedOps
};

      

  

