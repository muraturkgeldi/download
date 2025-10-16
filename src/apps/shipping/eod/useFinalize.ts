import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export async function finalizeEod(manifestId:string, version?:number){
  const fn = httpsCallable(getFunctions(app), "finalizeManifest");
  let tries = 0;
  // küçük exponential backoff
  while (true){
    try{
      const r:any = await fn({ manifestId, expectedVersion: version });
      return r.data; // {ok, already, version}
    }catch(e:any){
      const msg = String(e?.message||"");
      const conflict = /aborted|version-conflict/i.test(msg);
      if (conflict && tries < 2){ // yeniden oku & tekrar dene
        await new Promise(r=> setTimeout(r, 300 * Math.pow(2, tries++)));
        version = undefined; // versiyonu gevşet (son durumu kabul et)
        continue;
      }
      throw e;
    }
  }
}
