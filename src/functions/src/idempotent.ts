import * as admin from "firebase-admin";
const db = admin.firestore();

/** Aynı __opId ile tekrarı yutar; ilk sonuç meta’ya yazılır */
export async function withIdem<T>(opId:string, fn:()=>Promise<T>){
  if (!opId) throw new Error("opId required");
  const ref = db.collection("_idem").doc(opId);
  return await db.runTransaction(async tx=>{
    const s = await tx.get(ref);
    if (s.exists){ const r:any=s.data(); return r.result as T; }
    const out = await fn();
    tx.set(ref, { at: admin.firestore.FieldValue.serverTimestamp(), result: out });
    return out;
  });
}
