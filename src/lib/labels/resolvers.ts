import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { getCached, setCached } from "@/lib/cache";
import { audit } from "@/lib/audit";
import { fieldMask } from "@/lib/auth/rbac";

export type Ctx = { orderId?:string; palletId?:string; sku?:string; customerId?:string };
export type Resolver = (ctx:Ctx, user?:{uid:string; role:any})=>Promise<Record<string,any>>;

export const resolvers: Record<string, Resolver> = {
  async order(ctx, user){
    if (!ctx.orderId) return {};
    const ck=`order:${ctx.orderId}`;
    const hit = await getCached(ck, 5*60_000); if (hit) return hit;         // 5 dk TTL
    // online deneyelim:
    try{
      const s = await getDoc(doc(db,"orders", ctx.orderId));
      if (!s.exists()) return {};
      const r:any = s.data();
      const safe = fieldMask(user||{role:"viewer"}, r);
      const out = { orderNo:safe.orderNo, consignee:safe.shipTo?.name, phone:safe.shipTo?.phone||"", address:safe.shipTo?.address||"", pieces: r.pieces||0, carrier: r.carrier||"", now:Date.now() };
      audit({ who: user?.uid||"anon", role: user?.role||"viewer", action:"read", entity:"orders", entityId:ctx.orderId, fields:Object.keys(out) });
      await setCached(ck, out); 
      return out;
    }catch{
      // offline fallback → cache yoksa boş dön
      return hit || {};
    }
  },
  async pallet(ctx){
    if (!ctx.palletId) return {};
    const ck=`pallet:${ctx.palletId}`;
    const hit = await getCached(ck, 5*60_000); if (hit) return hit;
    try {
        const s = await getDoc(doc(db,"pallets", ctx.palletId));
        if (!s.exists()) return {};
        const r:any = s.data();
        const out = {
            palletNo: r.palletNo,
            cartons: r.cartonCount,
            gross: r.grossKg,  net: r.netKg,
            dims: `${r.width}x${r.depth}x${r.height} cm`,
        };
        await setCached(ck, out);
        return out;
    } catch {
        return hit || {};
    }
  },
  async product(ctx){
    if (!ctx.sku) return {};
    const ck=`product:${ctx.sku}`;
    const hit = await getCached(ck, 5*60_000); if (hit) return hit;
    try {
        const s = await getDoc(doc(db,"products", ctx.sku));
        if (!s.exists()) return {};
        const r:any = s.data();
        const out = {
            sku: ctx.sku, name: r.name, uom: r.uom||"EA",
            ean13: r.ean13||"", itf14: r.itf14||"",
            origin: r.origin||"",
        };
        await setCached(ck, out);
        return out;
    } catch {
        return hit || {};
    }
  },
  async customer(ctx){
    if (!ctx.customerId) return {};
    const ck=`customer:${ctx.customerId}`;
    const hit = await getCached(ck, 5*60_000); if (hit) return hit;
    try{
        const s = await getDoc(doc(db,"customers", ctx.customerId));
        if (!s.exists()) return {};
        const r:any = s.data();
        const out = { customerRef: r.ref, vatNo: r.vatNo||"", note: r.labelNote||"" };
        await setCached(ck, out);
        return out;
    } catch {
        return hit || {};
    }
  }
};

export async function resolveData(keys:string[], ctx:Ctx, user?:{uid:string; role:any}){
  const merged:Record<string,any> = {};
  for (const key of keys){
    const fn = resolvers[key];
    if (!fn) continue;
    Object.assign(merged, await fn(ctx, user));
  }
  return merged;
}
