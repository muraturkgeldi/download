import net from "net";
import { minifyZpl, chunkZpl } from "@/lib/zpl/minify";

export async function sendRawToPrinter(host:string, port:number, zpl:string|Buffer, opts?:{timeoutMs?:number; retries?: number}){
  const timeoutMs = opts?.timeoutMs ?? 8000;
  const retries   = opts?.retries ?? 3;

  let lastErr:any=null;
  for (let i=0;i<retries;i++){
    try{
      await new Promise<void>((res,rej)=>{
        const sock = new net.Socket();
        let done=false, timer:any=null;

        const connectAndSend = async () => {
          const payload = Buffer.isBuffer(zpl) ? zpl : Buffer.from(minifyZpl(zpl), "utf8");
          const chunks = Buffer.isBuffer(payload) ? [payload] : chunkZpl(payload.toString("utf-8")).map(c => Buffer.from(c, "utf-8"));

          for (const c of chunks){
            if (sock.destroyed) {
              rej(new Error("Socket destroyed during write"));
              return;
            }
            sock.write(c);
            await new Promise(r=>setTimeout(r,10)); // küçük gecikme
          }
          sock.end(); // flush+fin
        };

        sock.once("error", e=>{ if(done) return; done=true; clearTimeout(timer); sock.destroy(); rej(e); });
        sock.connect(port, host, connectAndSend);
        sock.once("close", ()=>{ if(done) return; done=true; clearTimeout(timer); res(); });
        timer = setTimeout(()=>{ if(done) return; done=true; sock.destroy(); rej(new Error("Argox timeout")); }, timeoutMs);
      });
      return { ok:true };
    }catch(e){ lastErr=e; await new Promise(r=>setTimeout(r, 500 * Math.pow(2,i))); }
  }
  return { ok:false, error: String(lastErr?.message || lastErr) };
}
