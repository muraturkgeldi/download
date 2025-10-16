import { db } from "@/lib/firebase/config";
import { doc, getDoc, addDoc, collection } from "firebase/firestore";
import { sendRawToPrinter } from "@/lib/print/raw-argox";
import { withRetry } from "./retry";

export async function sendToPool(pool:string, payload:string){
  const s = await getDoc(doc(db,"org_settings","main"));
  const pools = (s.data() as any)?.printers?.argoxPools||[];
  const p = pools.find((x:any)=>x.pool===pool); if(!p) throw new Error("pool-not-found");

  const alive = p.members.filter((m:any) => !m.down);
  if (!alive.length) throw new Error("pool-all-down");

  const idxKey = `rr_${pool}`;
  const base = (typeof localStorage !== "undefined" ? Number(localStorage.getItem(idxKey) || 0) : 0);

  // 1) Round-robin + retry
  for (let t=0; t<alive.length; t++){
    const i = (base + t) % alive.length;
    const m = alive[i];
    try{
      await withRetry(()=> sendRawToPrinter(m.host, m.port, payload, { timeoutMs:2500 }), 3, 250);
      if (typeof localStorage !== "undefined") localStorage.setItem(idxKey, String(i+1));
      return { ok:true, printer:m.name };
    }catch(e){
      // 2) Failover: sıradaki üyeye geç (telemetri kaydet)
      await addDoc(collection(db,"print_failovers"), { at: Date.now(), pool, failed:m.name, error:String(e) });
      continue;
    }
  }
  // 3) Son çare:
  throw new Error("all-printers-failed");
}
