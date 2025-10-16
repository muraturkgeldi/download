import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/firebase/config";

let roleCache: string | null = null;
export function getRole(){ return roleCache; }

export function watchRole(cb:(r:string|null)=>void){
  return onAuthStateChanged(auth, async (u:User|null)=>{
    if(!u){ roleCache=null; cb(null); return; }
    const t = await u.getIdTokenResult(true);
    roleCache = (t.claims?.role as string) || null;
    cb(roleCache);
  });
}
