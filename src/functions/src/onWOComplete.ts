import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import fetch from "node-fetch";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();

export const onWorkOrderComplete = functions.firestore
  .document("work_orders/{id}")
  .onUpdate(async (change) => {
    const before:any = change.before.data();
    const after:any  = change.after.data();
    
    if (before.status === "completed" || after.status !== "completed") return;

    const { moveFrom, moveTo, sku, qty } = after;
    if (!moveFrom || !moveTo || !sku || !qty) return;

    // Inventory güncelle
    const invFromRef = db.collection("inventory").doc(`${moveFrom}_${sku}`);
    const invToRef   = db.collection("inventory").doc(`${moveTo}_${sku}`);
    
    await db.runTransaction(async tx => {
      const fromDoc = await tx.get(invFromRef);
      const toDoc   = await tx.get(invToRef);
      
      const fromQty = (fromDoc.exists ? (fromDoc.data() as any).qtyBase : 0) - qty;
      const toQty   = (toDoc.exists ? (toDoc.data() as any).qtyBase : 0) + qty;
      
      tx.set(invFromRef, { qtyBase: Math.max(0, fromQty) }, { merge: true });
      tx.set(invToRef,   { qtyBase: toQty }, { merge: true });
    });

    // Kapasite güncelle
    const [fromCapSnap, toCapSnap] = await Promise.all([
      db.collection("loc_capacity").doc(moveFrom).get(),
      db.collection("loc_capacity").doc(moveTo).get()
    ]);

    const productSnap = await db.collection("products").doc(sku).get();
    const v = (productSnap.data()?.volDm3 || 0) * qty;
    const w = (productSnap.data()?.wtKg || 0) * qty;

    const updateCapacity = async (snap: admin.firestore.DocumentSnapshot, deltaV: number, deltaW: number) => {
      if (!snap.exists) return;
      const data = snap.data() as any;
      return snap.ref.set({
        curVolDm3: (data.curVolDm3 || 0) + deltaV,
        curWtKg: (data.curWtKg || 0) + deltaW
      }, { merge: true });
    };

    await Promise.all([
      updateCapacity(fromCapSnap, -v, -w),
      updateCapacity(toCapSnap, v, w)
    ]);

    // Etiket yeniden bas
    const baseUrl = process.env.FUNCTION_REGION ? `https://${process.env.FUNCTION_REGION}-${process.env.GCLOUD_PROJECT}.cloudfunctions.net` : 'http://localhost:5001';
    
    try {
        await fetch(`${baseUrl}/api/print/reprint`, {
          method:"POST",
          headers:{ "Content-Type":"application/json", "Authorization": `Bearer ${await admin.auth().createCustomToken("server")}` },
          body:JSON.stringify({ woId: change.after.id })
        });
    } catch(e) {
        console.error("Failed to trigger reprint:", e);
    }
  });
