import { doc, getDoc, setDoc, deleteDoc, serverTimestamp, arrayUnion, arrayRemove, updateDoc, addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { can } from "@/lib/authz";
import { getPolicy } from "@/lib/server/auth"; // Assuming this exists

export async function tryLock(loc:string, uid:string, ttlMs=120000, priority = 1, allowPreempt = false){
  const ref = doc(db,"locks",loc);
  const s = await getDoc(ref);
  const now=Date.now();
  
  if (s.exists()) {
    const cur = s.data() as any;
    const stale = (now - (cur.at||now)) > (cur.ttlMs||ttlMs);
    if (stale) {
      await deleteDoc(ref);
    } else {
        if (allowPreempt && (priority||1) > (cur.priority||1)) {
             await overrideLock(loc, { uid, role: "supervisor" }); // Assuming role
        } else {
             return false;
        }
    }
  }
  
  await setDoc(ref,{ by:uid, at:now, ttlMs, heartbeat: serverTimestamp(), priority });
  return true;
}

export async function heartbeat(loc:string, uid:string){
  const ref = doc(db,"locks",loc); 
  const s = await getDoc(ref);
  if (s.exists() && s.data().by===uid) await setDoc(ref,{ heartbeat: serverTimestamp(), at: Date.now() }, { merge:true });
}

export async function releaseLock(loc:string, uid:string){
  const ref = doc(db, "locks", loc);
  const s = await getDoc(ref);
  if (s.exists() && s.data().by === uid) await deleteDoc(ref);
}

export async function enqueueLock(loc:string, uid:string){
  const ref = doc(db,"locks",loc);
  await updateDoc(ref, { queue: arrayUnion({ uid, ts: Date.now() }) });
}

export async function dequeueLock(loc:string, uid:string){
  const ref = doc(db,"locks",loc);
  const s = await getDoc(ref);
  if (!s.exists()) return;
  const queue = (s.data()?.queue || []).filter((u: any) => u.uid !== uid);
  await updateDoc(ref, { queue });
}

export async function handoffLock(loc:string, fromUid:string, toUid:string){
  const ref = doc(db,"locks",loc); const s=await getDoc(ref);
  const r = s.data() as any;
  if (r.by!==fromUid || !r.allowHandOff) throw new Error("forbidden");
  await updateDoc(ref, { by: toUid, at: Date.now(), queue: (r.queue||[]).filter((q:any)=> q.uid!==toUid) });
  // audit
  await addDoc(collection(db,"lock_audit"), { loc, by:fromUid, to:toUid, at:Date.now(), type:"handoff" });
}

export async function overrideLock(loc: string, me: { uid: string; role: string }) {
    // This is a placeholder for a real policy fetching mechanism
    const policy = { roles: { supervisor: ["locks:override"] }, users: { [me.uid]: [me.role] } }; 
    if (!can(policy, me.uid, "locks:override")) throw new Error("forbidden");
    const ref = doc(db, "locks", loc);
    const s = await getDoc(ref);
    if (!s.exists()) return true;
    await addDoc(collection(db, "lock_audit"), { loc, by: s.data().by, overriddenBy: me.uid, at: Date.now(), reason: "manual-override" });
    await deleteDoc(ref);
    return true;
}
