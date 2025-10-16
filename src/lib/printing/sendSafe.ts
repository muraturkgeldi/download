import { sendTSPL } from "./send";
import { pickFallback } from "./failover";
import { speak } from "@/lib/voice";

export async function sendWithFailover(raw:string, printer:any){
  try{
    await sendTSPL(raw, printer);
  }catch(e){
    const fb = await pickFallback(printer);
    if (!fb) throw e;
    speak(`${printer.name} çevrimdışı. ${fb.name} yazıcısına geçiyorum.`);
    await sendTSPL(raw, fb);
    return { failover:true, to: fb.id };
  }
  return { failover:false };
}
