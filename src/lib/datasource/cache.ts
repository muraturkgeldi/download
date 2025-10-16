type Entry = { at:number; data:any };
const mem = new Map<string,Entry>();
export async function cachedFetch<T>(key:string, ttlMs:number, loader:()=>Promise<T>):Promise<T>{
  const e = mem.get(key);
  const now = Date.now();
  if (e && (now - e.at) < ttlMs) return e.data as T;
  const data = await loader();
  mem.set(key, { at: now, data });
  return data;
}
