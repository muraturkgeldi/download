import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}

export const onCollisionAlert = functions.firestore
  .document("collision_alerts/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data(); // { aId, bId, dist, ttc, audience:['uid1','uid2'] }
    if (!r.audience || !r.audience.length) return;
    
    const tokensSnap = await admin.firestore().getAll(...r.audience.map((u:string)=> admin.firestore().doc(`push_tokens/${u}`)));
    const tokens = tokensSnap.map(s=> (s.data() as any)?.token).filter(Boolean);
    
    if (!tokens.length) return;
    
    await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title:"Çarpışma Uyarısı", body:`${r.aId} ↔ ${r.bId} • ${r.dist.toFixed(1)}m ${r.ttc?`• ${r.ttc.toFixed(1)}s`:``}` },
      data: { type:"collision", a:r.aId, b:r.bId }
    });
  });
