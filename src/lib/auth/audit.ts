import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function auditLogin(uid:string){
  const ua = navigator.userAgent;
  const device = /Mobile|Android|iPhone/i.test(ua) ? "mobile" : "desktop";
  const ip = (await fetch("https://api.ipify.org?format=json").then(r=>r.json()).catch(()=>({ip:"unknown"}))).ip;
  await addDoc(collection(db,"auth_audit"),{
    uid, device, ua, ip, at: new Date()
  });
}
