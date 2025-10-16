import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

function dayKeyTR(d=new Date()){
  const fmt = new Intl.DateTimeFormat("tr-TR", { timeZone:"Europe/Istanbul", year:"numeric", month:"2-digit", day:"2-digit" });
  const parts = fmt.formatToParts(d);
  const y = parts.find(p=>p.type==="year")!.value;
  const m = parts.find(p=>p.type==="month")!.value;
  const dd= parts.find(p=>p.type==="day")!.value;
  return `${y}-${m}-${dd}`;
}

/** Görev atanırken aynı gün için checklist var mı? Yoksa blocked:true bayrağı ekler. */
export const guardChecklistOnAssign = functions.firestore
  .document("dispatch/{id}")
  .onCreate(async (snap)=>{
    const r:any = snap.data();
    const forkId = r.forklift || r.forkId;
    if(!forkId) return;

    const day = dayKeyTR();
    const id  = `${forkId}__${day}`;
    const log = await db.collection("checklist_logs").doc(id).get();
    if (!log.exists){
      await snap.ref.set({ blocked:"checklist_required" }, { merge:true });
      // forklift doc’una da işaret düş (istemci modal’ı açsın)
      await db.collection("forklifts").doc(forkId).set({ needsChecklist:true }, { merge:true });
    }
  });