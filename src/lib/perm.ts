import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

let cache:Record<string,string[]>|null=null;
export async function loadRoleMatrix(){
  if (cache) return cache;
  const s = await getDoc(doc(db,"org_settings","main"));
  cache = (s.exists()? (s.data() as any).rbac?.roles : null) || {};
  return cache;
}
export async function hasPerm(role:string, perm:string){
  const m = await loadRoleMatrix();
  const list = m[role]||[];
  return list.includes("*") || list.includes(perm) || list.some(p=>{
    if (p.endsWith(":*")) return perm.startsWith(p.slice(0,-1));
    return false;
  });
}
