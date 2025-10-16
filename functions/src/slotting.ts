import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

function norm(val:number, min:number, max:number){ if (max<=min) return 0; return (val-min)/(max-min); }
function compat(l:any, skuMeta:any){
  // tehlikeli/soğuk-zincir/raf tipi uyumu
  let s = 1;
  if (skuMeta.haz && l.hazOk!==true) s -= 0.6;
  if (skuMeta.cold && l.cold!==true) s -= 0.5;
  if (skuMeta.pallet && l.type!=="PALLET") s -= 0.2;
  return Math.max(0, s);
}
function aislePenalty(a:any, stage:any){ // STAGE → loc
  if (a.aisle==null || stage.aisle==null) return 0;
  return a.aisle===stage.aisle ? 0 : 0.2; // 0..1 ceza; ayardan okunabilir
}
function capacityPenalty(locCap:any, skuMeta:any){
  const vLeft = Math.max(0, (locCap.maxVolDm3||0) - (locCap.curVolDm3||0));
  const wLeft = Math.max(0, (locCap.maxWtKg||0) - (locCap.curWtKg||0));
  const fitV = vLeft >= (skuMeta.volDm3||0);
  const fitW = wLeft >= (skuMeta.wtKg||0);
  if (fitV && fitW) return 1;      // tam uygun
  if (fitV || fitW) return 0.6;    // kısmen uygun
  return 0.2;                      // uygun değil (ama liste dışı bırakmıyoruz)
}

export const suggestSlots = functions.https.onCall(async (data, ctx)=>{
  if (!ctx.auth) throw new functions.https.HttpsError("unauthenticated","login");
  const { sku, k=5 } = data||{};
  if(!sku) throw new functions.https.HttpsError("invalid-argument","sku");

  const since = new Date(Date.now()-30*24*3600e3);
  const ledger = await db.collection("stock_ledger").where("sku","==", sku).where("kind","==","ISSUE").where("at",">=", since).get();
  const velocity = ledger.docs.reduce((s,d)=> s + Math.abs((d.data() as any).qty||0), 0); // adet / 30g

  // SKU meta (FIFO/lot/tehlike/soğuk)
  const skuDoc = await db.collection("products").doc(sku).get();
  const skuMeta:any = skuDoc.exists ? skuDoc.data() : {};
  const fifo = Boolean(skuMeta.fifo); // FIFO zorunlu mu?

  const locSnap = await db.collection("loc_index").get();
  const locs = locSnap.docs.map(d=> ({ ...(d.data() as any) })).filter(l=> l.usable!==false);

  // stage loc
  const stDoc = await db.collection("loc_index").doc("STAGE").get();
  const STAGE = stDoc.exists? stDoc.data() : { aisle:0, x:0, y:0 };

  const xs = locs.map(l=>l.x||0), ys = locs.map(l=>l.y||0);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
  const spanX=maxX-minX||1, spanY=maxY-minY||1;

  // FIFO/lot kısıtı: SKU zaten varsa SAME-LOC öncelik
  const invSame = await db.collection("inventory").where("sku","==",sku).get();
  const existingLocs = new Set(invSame.docs.map(d=>(d.data() as any).loc));
  
  const capSnap = await db.collection("loc_capacity").get();
  const capMap = new Map(capSnap.docs.map(d=> [d.id, d.data()]));

  const α=0.45, β=0.35, γ=0.12, δ=0.08, κ=0.25;

  const vN = Math.min(1, velocity/100);
  const scored = locs.map(l=>{
    const dx = norm(l.x||0, minX, maxX), dy = norm(l.y||0, minY, maxY);
    const distN = Math.sqrt(dx*dx + dy*dy);
    const comp = compat(l, skuMeta);
    const ap = aislePenalty(l, STAGE);
    const distWithPenalty = Math.min(1, distN + ap);
    const fifoBoost = fifo ? (existingLocs.has(l.loc) ? 1 : 0) : 0;
    const cap = capacityPenalty(capMap.get(l.loc)||{}, skuMeta);
    const score = α*vN + β*(1 - distWithPenalty) + γ*comp + δ*fifoBoost + κ*cap;
    return { loc:l.loc, score:Number(score.toFixed(4)), zone:l.zone, aisle:l.aisle, bay:l.bay, type:l.type };
  }).sort((a,b)=> b.score - a.score);

  return { ok:true, sku, velocity, fifo, top: scored.slice(0,k) };
});
