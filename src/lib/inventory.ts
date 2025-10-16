import { collection, getDocs, limit, query, runTransaction, where, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { logEvent } from "@/utils/logEvent";

async function getProductRefBySku(sku: string) {
  const q = query(collection(db, "products"), where("sku", "==", sku), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error("Ürün bulunamadı");
  return doc(db, "products", snap.docs[0].id);
}

export async function commitMoveBySku(sku: string, qty: number, dir: "in" | "out") {
  const ref = await getProductRefBySku(sku);
  await runTransaction(db, async (tx) => {
    const ds = await tx.get(ref);
    if (!ds.exists()) throw new Error("Ürün silinmiş");
    const d = ds.data() as any;
    const next = dir === "in" ? (d.stock ?? 0) + qty : (d.stock ?? 0) - qty;
    if (next < 0) throw new Error("Yetersiz stok");
    tx.update(ref, { stock: next, updatedAt: serverTimestamp() });
  });
  await logEvent({
    action: dir === "in" ? "stok_giris" : "stok_cikis",
    details: { sku, qty },
    module: "inventory",
    userId: "unknown", // This should be replaced with the actual user ID
  });
}
