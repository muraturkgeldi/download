import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

export async function mergeWithDefaults(templateName:string, data:Record<string,any>){
  try{
    const s = await getDoc(doc(db,"org_settings","main"));
    const defs = (s.data()?.labelDefaults || {})[templateName] || {};
    return { ...defs, ...data }; // data öncelikli
  }catch{
    return { ...data };
  }
}
