import { db } from "@/lib/firebase/config"; 
import { doc, getDoc } from "firebase/firestore";
import { resolveDeviceId } from "../device";

export async function selectPrinterForDevice(){
  const devId = resolveDeviceId();
  const ds = await getDoc(doc(db,"devices", devId));
  const pref = ds.exists()? (ds.data() as any).argoxProfile : null;
  const org = await getDoc(doc(db,"org_settings","main"));
  const all = org.data()?.printers?.argoxProfiles || [];
  return pref ? all.find((p:any)=>p.name===pref) : all[0];
}
