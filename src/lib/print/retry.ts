export async function withRetry<T>(fn:()=>Promise<T>, attempts=3, backoffMs=300){
  let last:any;
  for (let i=0;i<attempts;i++){
    try { return await fn(); } catch(e){ last=e; await new Promise(r=>setTimeout(r, backoffMs*Math.pow(2,i))); }
  }
  throw last;
}
