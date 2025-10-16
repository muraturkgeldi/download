export type PerfSample = { label:string; ms:number; at:number };
const buf:PerfSample[]=[];
export function timeit<T>(label:string, fn:()=>T|Promise<T>):Promise<T>{
  const t0 = performance.now();
  return Promise.resolve(fn()).then((v)=>{ const ms=performance.now()-t0; buf.push({ label, ms, at: Date.now() }); return v; });
}
export function readPerf(limit=200){ return buf.slice(-limit); }
