import { getMessaging, getToken } from "firebase/messaging";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { app } from "@/lib/firebase/config";

export async function registerPush(uid:string){
  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: process.env.NEXT_PUBLIC_VAPID! });
  await setDoc(doc(db,"push_tokens", uid), { token, at: Date.now() }, { merge:true });
}
