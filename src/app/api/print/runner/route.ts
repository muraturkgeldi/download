import { NextResponse } from "next/server";
import net from "net";
import { collection, getDocs, limit, orderBy, query, updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

async function sendRaw(ip:string, data:string|Uint8Array, port=9100){
  return new Promise<void>((res,rej)=>{
    const s = new net.Socket(); s.setTimeout(5000);
    s.connect(port, ip, ()=> s.write(data, ()=>{ s.end(); res(); }));
    s.on("error", rej); s.on("timeout", ()=>{ s.destroy(); rej(new Error("timeout")); });
  });
}

function escposText(text:string){
  // Basit ESC/POS sarıcısı (UTF-8 yazıcılar için)
  const cmds = [
    "\x1B@\x1D!\x11",          // init + double height/width
    text + "\n",
    "\x1D!\x00",               // normal
    "\n\n\n",
    "\x1DVA\x00"               // cut
  ].join("");
  return new TextEncoder().encode(cmds);
}

export async function POST(){
  const q = query(collection(db,"print_jobs"), where("status", "==", "pending"), orderBy("createdAt","asc"), limit(10));
  const snap = await getDocs(q);
  let processed = 0;

  for (const d of snap.docs){
    const j:any = d.data();
    try{
      if (!j.printerIp) throw new Error("printerIp required");

      if (j.type==="zpl" || j.type==="tspl"){
        // TSPL ve ZPL genelde 9100’ü kabul eder; payload düz metin
        await sendRaw(j.printerIp, String(j.payload), j.port||9100);
      }else if (j.type==="escpos"){
        const bytes = typeof j.payload==="string" ? escposText(j.payload) : new Uint8Array(j.payload);
        await sendRaw(j.printerIp, bytes, j.port||9100);
      }else{
        throw new Error("unknown type: "+j.type);
      }

      await updateDoc(doc(db,"print_jobs", d.id), { status:"done" });
      processed++;
    }catch(e:any){
      await updateDoc(doc(db,"print_jobs", d.id), { status:"error", error:String(e?.message||e), retries:(j.retries||0)+1 });
    }
  }
  return NextResponse.json({ ok:true, processed });
}
