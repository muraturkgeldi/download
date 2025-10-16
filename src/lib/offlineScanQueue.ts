"use client";
import { set, get, del, keys } from "idb-keyval";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";


const DB="wms_scans", STORE="scans";

type Job = { id:string; data: { type:"SERIAL"|"LOT"|"SKU"; value:string; ctx?:any }; ts:number; sent:boolean };

function open(){ return new Promise<IDBDatabase>((res,rej)=>{ const r=indexedDB.open(DB,1); r.onupgradeneeded=()=> r.result.createObjectStore(STORE,{ keyPath:"id" }); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }

export async function queueScan(data:{ type:"SERIAL"|"LOT"|"SKU"; value:string; ctx?:any }){
  const db=await open(); const tx=db.transaction(STORE,"readwrite"); const st=tx.objectStore(STORE);
  const id=`${Date.now()}_${Math.random().toString(36).slice(2)}`;
  await new Promise((res,rej)=>{ const req=st.put({ id, data, ts:Date.now(), sent:false }); req.onsuccess=()=>res(null); req.onerror=()=>rej(req.error); });
  db.close(); 
  scheduleFlush();
  return id;
}

export async function flushScans(){
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const db=await open(); const tx=db.transaction(STORE,"readwrite"); const st=tx.objectStore(STORE);
  const all:Job[] = await new Promise(res=>{ const arr:Job[]=[]; const c=st.openCursor(); c.onsuccess=(e:any)=>{ const cur=e.target.result; if(cur){ arr.push(cur.value); cur.continue(); } else res(arr); }; });
  
  for (const it of all){
    if (it.sent) continue;
    try{
      const call = httpsCallable(getFunctions(app), "ingestScan"); // Assuming a cloud function `ingestScan`
      await call(it.data);
      await new Promise(r=>{ const req=st.delete(it.id); req.onsuccess=()=>r(null); });
    }catch(e){ 
      console.error("Flush failed for job", it.id, e);
      // Keep in queue for next try
      break; 
    }
  }
  db.close();
}

let flushTimer: any = null;
function scheduleFlush(delay = 500){
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flushScans, delay);
}


if (typeof window !== "undefined"){
  window.addEventListener("online", flushScans);
  setInterval(flushScans, 15_000);
}
