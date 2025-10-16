import * as admin from "firebase-admin";
const db = admin.firestore();

/** dakikada N çağrı limiti */
export async function rateLimit(uid:string, key:string, N=60){
  const id = `${uid}:${key}:${new Date().toISOString().slice(0,16)}`; // YYYY-MM-DDTHH:MM
  const ref = db.collection("_ratelimit").doc(id);
  return await db.runTransaction(async tx=>{
    const s=await tx.get(ref); const cur=(s.exists? (s.data() as any).n:0)+1;
    if (cur > N) throw new Error("rate-limit");
    tx.set(ref, { n: cur }, { merge:true });
    return cur;
  });
}
