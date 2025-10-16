"use client";
import { onSnapshot, query, collection, getDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export type Movement = {
  sku: string;        // ürün kodu (şimdilik text)
  qty: number;        // +giriş / -çıkış
  loc?: string;       // lokasyon kodu (opsiyon)
  source?: string;    // "putaway" | "adjustment" | ...
  ref?: string | null;       // referans kodu (GR-..., PW-...)
};

export async function postMovement(mv: Movement) {
  const fns = getFunctions(app);
  const call = httpsCallable(fns, "postMovement");
  await call({ movement: mv });
}

export async function postMovementsBulk(mvs: Movement[]) {
    const fns = getFunctions(app);
    const call = httpsCallable(fns, "postMovements");
    await call({ movements: mvs });
}


export type BalanceRow = { sku: string; loc?: string; qty: number };

export function watchBalances(cb: (rows: BalanceRow[]) => void) {
  const q = query(collection(db, "stock_balance"));
  return onSnapshot(q, snap => {
    const rows = snap.docs.map(d => d.data() as BalanceRow);
    rows.sort((a,b)=> (a.sku+b.loc||"").localeCompare(b.sku+b.loc||""));
    cb(rows);
  });
}

export async function getBalanceOnce(sku: string, loc?: string | null): Promise<number> {
    const key = `${sku}::${loc || "__ANY__"}`;
    const s = await getDoc(doc(db, "stock_balance", key));
    return s.exists() ? Number((s.data() as any).qty || 0) : 0;
}
