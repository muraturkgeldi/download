"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { set, get, del, keys } from "idb-keyval";
import { app } from "@/lib/firebase/config";
import sha1 from "crypto-js/sha1";

type Job = { id:string; fn:string; payload:any; retries:number; created:number };

const STORE_PREFIX = "wms_offq_";

export async function enqueue(fn:string, payload:any){
  const job:Job = { id: `${Date.now()}_${Math.random().toString(36).slice(2,7)}`, fn, payload, retries:0, created: Date.now() };
  await set(STORE_PREFIX+job.id, job);
  scheduleSyncSoon();
  return job.id;
}

export async function enqueueIdem(fn:string, payload:any, meta:{clientId:string; seq:number}){
  const raw = `${meta.clientId}:${meta.seq}:${fn}:${JSON.stringify(payload)}`;
  const opId = sha1(raw).toString();
  return enqueue(fn, { ...payload, __opId: opId });
}


export async function flush(){
  const ks = await keys();
  for (const k of ks){
    if (typeof k !== "string" || !k.startsWith(STORE_PREFIX)) continue;
    const job = await get(k) as Job;
    try{
      const call = httpsCallable(getFunctions(app), job.fn);
      await call(job.payload);
      await del(k);
    }catch(e){
      // ağ yoksa bırak; çok hata varsa da bırak (üstte kalsın)
      job.retries++;
      if (job.retries <= 5) await set(k, job);
      return; // birinde hata varsa turu bitir
    }
  }
}

let syncTimer:any = null;
function scheduleSyncSoon(){ clearTimeout(syncTimer); syncTimer = setTimeout(()=>flush(), 500); }

// online olunca dene
if (typeof window !== "undefined"){
  window.addEventListener("online", ()=> scheduleSyncSoon());
}

// görünür bekleyen sayısı
export async function pendingCount(){
  const ks = await keys();
  return ks.filter(k => typeof k==="string" && k.startsWith(STORE_PREFIX)).length;
}
