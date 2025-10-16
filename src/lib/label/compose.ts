import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

export type ShipCtx = {
  SHIP_ID:string; TRACK?:string;
  FROM_NAME?:string; FROM_ADDR1?:string; FROM_POSTAL?:string;
  TO_NAME?:string; TO_ADDR1?:string; TO_POSTAL?:string;
  WEIGHT?:string; DATE?:string; BARCODE?:string;
};

export async function composeLabel(templateId:string, ctx:ShipCtx){
  const t = await getDoc(doc(db,"zpl_templates", templateId));
  if (!t.exists()) throw new Error("template not found");
  const tpl = t.data() as any;
  if (tpl.lang==="ZPL"){
    let out = tpl.body as string;
    Object.entries(ctx).forEach(([k,v])=> out = out.replaceAll(`{${k}}`, String(v??"")));
    return { type:"zpl", payload: out };
  }else if (tpl.lang==="TSPL"){
    let out = tpl.body as string;
    Object.entries(ctx).forEach(([k,v])=> out = out.replaceAll(`{${k}}`, String(v??"")));
    return { type:"tspl", payload: out };
  }
  throw new Error("unsupported template lang");
}
