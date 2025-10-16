import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { shortestPath } from "./pathfind";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const nightlyReslot = functions.pubsub.schedule("every day 01:30").onRun(async ()=>{
  const caps = await db.collection("loc_capacity").get();
  const over = caps.docs
    .map(d=> ({ loc:d.id, ...(d.data() as any) }))
    .filter(x=> (x.curVolDm3||0)>(x.maxVolDm3||0) || (x.curWtKg||0)>(x.maxWtKg||0));

  const graphSnap = await db.collection("loc_graph").get();
  const graph = Object.fromEntries(graphSnap.docs.map(d=> [d.id, d.data()]));

  for (const c of over){
    // o lokasyondaki en büyük hacimli SKU’yu bul
    const inv = await db.collection("inventory").where("loc","==", c.loc).get();
    const items = inv.docs.map(d=> d.data() as any);
    const top = items.sort((a,b)=> (b.qtyBase||0) - (a.qtyBase||0))[0];
    if (!top) continue;

    // öneri slot al
    // In a real scenario, you would call the suggestSlots function or its core logic here.
    // For this example, we'll use a placeholder.
    const sugg = { loc: "AUTO-1" }; 

    const route = shortestPath(c.loc, sugg.loc, graph);

    // öneri kaydı
    await db.collection("reslot_suggestions").add({
      at: admin.firestore.FieldValue.serverTimestamp(),
      from: c.loc, to: sugg.loc, sku: top.sku, qty: top.qtyBase||0, reason:"over_capacity",
      route
    });
  }
});
