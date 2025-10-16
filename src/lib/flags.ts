import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

let cache:any=null;
export async function getFlags(){
  if (cache) return cache;
  const s=await getDoc(doc(db,"org_settings","flags"));
  cache = s.data()||{ features:{}, overrides:{} };
  return cache;
}
export async function isEnabled(uid:string, key:string){
  const f = (await getFlags());
  if (f.overrides?.[uid]?.includes("*") || f.overrides?.[uid]?.includes(key)) return true;
  const feat = f.features?.[key]; if (!feat?.on) return false;
  // rollout: kullanıcı hash’ine göre yüzde
  let h=0; for (const c of uid) h = (h*31 + c.charCodeAt(0)) % 1000;
  const bucket = h % 100;
  return bucket < (feat.rollout||0);
}
