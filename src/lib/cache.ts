const DB="wms_cache", STORE="kv";
function open(){ return new Promise<IDBDatabase>((res,rej)=>{ const r=indexedDB.open(DB,1); r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:"k"}); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
export async function getCached<T=any>(k:string, ttlMs:number){
  try{
    const db=await open(); const tx=db.transaction(STORE,"readonly"); const st=tx.objectStore(STORE);
    const row: any = await new Promise(res=>{ const q=st.get(k); q.onsuccess=()=>res(q.result); q.onerror=()=>res(null); });
    db.close(); if(!row) return null;
    if (Date.now() - (row.ts||0) > ttlMs) return null;
    return row.v as T;
  }catch{ return null; }
}
export async function setCached(k:string, v:any){
  try{ const db=await open(); const tx=db.transaction(STORE,"readwrite"); const st=tx.objectStore(STORE); await new Promise(res=>{ const p=st.put({k, v, ts:Date.now()}); p.onsuccess=()=>res(null); }); db.close(); }catch{}
}
