
import { insidePoly, haversine } from "@/lib/geo";
import { collection, getDocs, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { speak } from "@/lib/mobile/tts";
import { effectiveSpeedLimitKph } from "@/lib/effectiveLimit";
import type { Zone } from "@/lib/limitSchedule";
import { buzzErr } from "@/lib/mobile/haptics";


let zones:Zone[]|null=null;
export async function loadZones(){
  const s = await getDocs(collection(db,"speed_zones"));
  zones = s.docs.map(d=> d.data() as any);
}
type Pt = {lat:number;lng:number;ts:number};

export async function checkSpeedLimit(prev:Pt, cur:Pt, forkId: string){
  if(!zones) await loadZones();
  const dt = Math.max(0.1,(cur.ts - prev.ts)/1000);
  const vms = haversine(prev,cur) / dt;        // m/s
  const vkph = vms * 3.6;
  const hit = zones!.find(z=> insidePoly(cur, z.polygon));

  if(!hit) return { violation:false };

  const limit = await effectiveSpeedLimitKph(hit, new Date(cur.ts));

  if (limit === null) return { violation:false, reason:"skip-offhours" };

  if (limit === 0) {
    // block → blokaj uyarısı
    speak("Mesai dışı: operasyon bloke.");
    buzzErr();
    return { violation:true, zone:hit.name, limit:0, speed:vkph, blocked:true };
  }

  if (vkph > limit) {
      speak(`Hız limiti ihlali: ${hit.name}. Limit ${limit} kilometre!`);
      buzzErr();

      const violationData = { violation:true, zone:hit.name, limit:limit, speed:vkph, forkId, at:new Date(cur.ts), lat:cur.lat, lng: cur.lng };
      // Don't await this, let it run in the background
      addDoc(collection(db,"violations"), violationData);

      return violationData;
  }
  return { violation:false };
}

      