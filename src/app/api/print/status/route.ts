import { NextResponse } from "next/server";

type Status = { ok:boolean; detail?:any };
let cache:{at:number; data:Status} = { at:0, data:{ ok:true } };

async function talk(name:string){ /* gerçek IO */ return { name, ok:true }; }

async function probeAll():Promise<Status>{
  const timeout = (p:Promise<any>, ms:number)=>
    Promise.race([p, new Promise((_,r)=>setTimeout(()=>r(new Error("timeout")), ms))]);
  const names = ["ARGOX-01","ARGOX-02"];
  const res = await Promise.allSettled(names.map(n=> timeout(talk(n), 800)));
  const up = res.filter(r=> r.status==="fulfilled").length;
  return { ok: up>0, detail: res.map((r,i)=>({ name:names[i], ok:r.status==="fulfilled" })) };
}


export async function POST(){
  const now = Date.now();
  if (now - cache.at > 10_000){ 
      cache.at = now; 
      probeAll().then(d=> cache={at:Date.now(), data:d}).catch(()=>{}); 
  }
  return NextResponse.json({ ok:true, cachedAt: cache.at, status: cache.data });
}
