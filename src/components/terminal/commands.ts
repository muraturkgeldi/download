'use client';
import { db, auth } from '@/lib/firebase/config';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import { logEvent } from '@/utils/logEvent';

export type CommandResult = { output: string[] };

type CommandHandler = (args: string[]) => Promise<CommandResult>;

const help: CommandHandler = async () => ({
  output: [
    'Komutlar:',
    " help                                  - bu ekran",
    " find <sku>                            - SKU ile ürünü getir",
    " in <sku> <adet>                       - stoğa giriş",
    " out <sku> <adet>                      - stoktan düş",
    " logs [n]                              - son n log (varsayılan 10, admin)",
    " clear                                 - ekranı temizle",
  ],
});

const clear: CommandHandler = async () => ({ output: ['\u001bc'] });

const findProduct: CommandHandler = async ([sku]) => {
  if (!sku) return { output: ['Kullanım: find <sku>'] };
  const q = query(collection(db, 'products'), where('sku', '==', sku), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return { output: ['Ürün bulunamadı.'] };
  const data = snap.docs[0].data() as any;
  return {
    output: [
      `SKU: ${data.sku}`,
      `Ad: ${data.name ?? '-'}`,
      `Stok: ${data.stock ?? 0}`,
      `MinStok: ${data.minStock ?? 0}`,
    ],
  };
};

async function txMove(sku: string, qty: number, dir: 'in' | 'out') {
  const q = query(collection(db, 'products'), where('sku', '==', sku), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error('Ürün bulunamadı');
  const ref = doc(db, 'products', snap.docs[0].id);

  await runTransaction(db, async (tx) => {
    const ds = await tx.get(ref);
    if (!ds.exists()) throw new Error('Ürün silinmiş');
    const d = ds.data() as any;
    const next = dir === 'in' ? (d.stock ?? 0) + qty : (d.stock ?? 0) - qty;
    if (next < 0) throw new Error('Yetersiz stok');
    tx.update(ref, { stock: next, updatedAt: serverTimestamp() });
  });
}

const stockIn: CommandHandler = async ([sku, adet]) => {
  const n = Number(adet);
  if (!sku || !adet || isNaN(n) || n <= 0)
    return { output: ['Kullanım: in <sku> <adet>'] };
  await txMove(sku, n, 'in');
  await logEvent({
    action: 'stok_giris',
    details: { sku, qty: n },
    module: 'inventory',
    userId: auth.currentUser?.uid
  });
  return { output: [`${sku} için +${n} stok girişi başarılı.`] };
};

const stockOut: CommandHandler = async ([sku, adet]) => {
  const n = Number(adet);
  if (!sku || !adet || isNaN(n) || n <= 0)
    return { output: ['Kullanım: out <sku> <adet>'] };
  await txMove(sku, n, 'out');
  await logEvent({
    action: 'stok_cikis',
    details: { sku, qty: n },
    module: 'inventory',
    userId: auth.currentUser?.uid
  });
  return { output: [`${sku} için -${n} stok çıkışı başarılı.`] };
};

const logs: CommandHandler = async ([nArg]) => {
  // Security check: Only admins should be able to view logs.
  // This should be enforced by Firestore rules, but we can add a client-side check as well.
  const user = auth.currentUser;
  if (!user) return { output: ["Yetki hatası: Giriş yapmalısınız."] };
  
  const userDoc = await getDoc(doc(db, "users", user.uid));
  const userData = userDoc.data();
  const isAdmin = userData?.role === 'admin' || userData?.role === 'superadmin';

  if (!isAdmin) {
      return { output: ["Yetki hatası: Bu komut sadece adminler içindir."] };
  }

  const n = Math.min(Number(nArg) || 10, 100);
  const q = query(
    collection(db, 'system_logs'),
    orderBy('createdAt', 'desc'),
    limit(n)
  );
  const snap = await getDocs(q);
  if (snap.empty) return { output: ['Log bulunamadı.'] };
  const rows = snap.docs.map((d) => d.data() as any);
  return {
    output: rows.map((r: any) => {
      const ts = r?.createdAt?.toDate
        ? r.createdAt.toDate().toLocaleString('tr-TR')
        : '';
      const detailsString = r.details ? JSON.stringify(r.details) : "";
      return `[${ts}] ${r.action} ${detailsString}`.trim();
    }),
  };
};

const registry: Record<string, CommandHandler> = {
  help,
  clear,
  find: findProduct,
  in: stockIn,
  out: stockOut,
  logs,
};

export async function runCommand(raw: string): Promise<CommandResult> {
  const [cmd, ...args] = raw.trim().split(/\s+/);
  if (!cmd) return { output: [] };
  const fn = registry[cmd.toLowerCase()];
  if (!fn) return { output: ["Bilinmeyen komut. 'help' yaz."] };

  try {
     return await fn(args);
  } catch(e: any) {
    return { output: [`Hata: ${e.message}`] };
  }
}
