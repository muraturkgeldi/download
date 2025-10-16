import { db } from "@/lib/firebase/config";
import { collection, doc, getDocs, limit, orderBy, query, runTransaction, where } from "firebase/firestore";
import { compareLoc } from "./locationOrder";

export async function claimNextTask(userId: string, type: "picking"|"putaway") {
  // Pending’leri çek (küçük partide), UI sırasına göre sırala:
  const col = type==="picking" ? "picking_tasks" : "putaway_tasks";
  const q = query(collection(db, col), where("status","==","pending"), limit(25));
  const snap = await getDocs(q);
  const list = snap.docs.map(d=>({ id:d.id, ...(d.data() as any) }));
  if (!list.length) return { ok:false, reason:"no_task" };

  // priority varsa önce ona göre, yoksa lokasyona göre
  list.sort((a,b)=>{
    const pa=(a as any).priority??999, pb=(b as any).priority??999;
    if (pa!==pb) return pa-pb;
    const la = type==="picking"?a.from:a.to, lb = type==="picking"?b.from:b.to;
    return compareLoc(la, lb);
  });

  const pick = list[0];

  // atomik claim (race safe)
  const ref = doc(db, col, pick.id);
  await runTransaction(db, async (tx) => {
    const cur = await tx.get(ref);
    if (!cur.exists()) throw new Error("gone");
    const data = cur.data() as any;
    if (data.status !== "pending" || data.assignedTo) {
      throw new Error("already_claimed");
    }
    tx.update(ref, { status:"in_progress", assignedTo:userId, claimedAt: new Date().toISOString() });
  });

  return { ok:true, id: pick.id };
}
