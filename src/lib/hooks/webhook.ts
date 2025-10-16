import crypto from "node:crypto";
export async function postWebhook(url:string, secret:string, body:any){
  const raw = JSON.stringify(body);
  const sig = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const r = await fetch(url, { method:"POST", headers:{ "Content-Type":"application/json", "X-Signature":sig }, body: raw });
  if (!r.ok) throw new Error(`WH ${r.status}`);
}
export async function withRetry(fn:()=>Promise<any>, times=4){
  let last:any=null; for (let i=0;i<times;i++){ try{ return await fn(); }catch(e){ last=e; await new Promise(r=>setTimeout(r, 500*Math.pow(2,i))); } }
  throw last;
}
