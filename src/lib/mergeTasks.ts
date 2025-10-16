import { collection, getDocs, query, where, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function mergeSameLocationTasks(colName: "picking_tasks" | "putaway_tasks") {
  const q = query(collection(db, colName), where("status", "==", "pending"));
  const snap = await getDocs(q);
  const all = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));

  const grouped: Record<string, any[]> = {};
  all.forEach(t => {
    const key = `${t.from || t.to || ""}_${t.sku}`;
    grouped[key] = grouped[key] || [];
    grouped[key].push(t);
  });

  for (const [key, arr] of Object.entries(grouped)) {
    if (arr.length < 2) continue;
    const main = arr[0];
    const totalQty = arr.reduce((s, x) => s + Number(x.qty || 0), 0);
    await updateDoc(doc(db, colName, main.id), { qty: totalQty });
    for (let i = 1; i < arr.length; i++) await deleteDoc(doc(db, colName, arr[i].id));
  }
}
