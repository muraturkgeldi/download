export async function withRetry<T>(fn:()=>Promise<T>, tries=3, waitMs=200){
  let err:any; for (let i=0;i<tries;i++){ try{ return await fn(); }catch(e){ err=e; await new Promise(r=>setTimeout(r, waitMs*(i+1))); }}
  throw err;
}
