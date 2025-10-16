import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const postMovement = functions.https.onCall(async (data, ctx) => {
    if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated", "login");
    const r = data as {
        id?: string; // idempotency
        kind: "RCV" | "ISSUE" | "TRANSFER";
        sku: string;
        qty: number;
        uom: string;
        fromLoc?: string;
        toLoc?: string;
        lot?: string;
        note?: string;
        __opId?: string; // For withIdem
    };
    if (!r?.kind || !r?.sku || !r?.qty) throw new functions.https.HttpsError("invalid-argument", "bad payload");

    const id = r.id || r.__opId || `${Date.now()}_${ctx.auth.uid}_${Math.random().toString(36).slice(2)}`;
    const ref = db.collection("stock_ledger").doc(id);

    await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists) return; // idempotent
        const at = admin.firestore.FieldValue.serverTimestamp();

        const { __opId, ...payload } = r;

        tx.set(ref, {
            ...payload,
            id,
            at,
            user: ctx.auth.uid,
            qtyBase: r.qty, // Assume UoM conversion is done on client
            source: "app",
        });

        const toKey = r.toLoc ? `${r.sku}__${r.toLoc}`.toUpperCase() : null;
        const fromKey = r.fromLoc ? `${r.sku}__${r.fromLoc}`.toUpperCase() : null;

        if (r.kind === "RCV" || r.kind === "TRANSFER") {
            if (toKey) {
                const invRef = db.collection("stock_balance").doc(toKey);
                const inv = await tx.get(invRef);
                const cur = inv.exists ? (inv.data() as any).qty || 0 : 0;
                tx.set(invRef, { sku: r.sku, loc: r.toLoc, qty: cur + Math.abs(r.qty), updatedAt: at }, { merge: true });
            }
        }
        if (r.kind === "ISSUE" || r.kind === "TRANSFER") {
            if (fromKey) {
                const invRef = db.collection("stock_balance").doc(fromKey);
                const inv = await tx.get(invRef);
                const cur = inv.exists ? (inv.data() as any).qty || 0 : 0;
                tx.set(invRef, { sku: r.sku, loc: r.fromLoc, qty: cur - Math.abs(r.qty), updatedAt: at }, { merge: true });
            }
        }
    });

    return { ok: true, id };
});
