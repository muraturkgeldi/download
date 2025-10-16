import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}

export const notifyNext = functions.firestore.document("locks/{loc}").onDelete(async (snap, ctx)=>{
  const r:any = snap.data(); 
  const next = r?.queue?.[0]?.uid; 
  if (!next) return;

  const tokDoc = await admin.firestore().doc(`push_tokens/${next}`).get();
  const token = tokDoc.data()?.token; 
  if (!token) return;
  
  try {
    await admin.messaging().send({ 
      token, 
      notification:{ title:"Sıra Sizde", body:`${ctx.params.loc} lokasyonu serbest.` }, 
      data:{ type:"lock-free", loc: ctx.params.loc }
    });
  } catch (error) {
    console.error("Failed to send notification for lock release:", error);
  }
});
