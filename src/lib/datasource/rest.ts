import { DataSource, DSReq } from ".";

export class RestSource implements DataSource{
  constructor(private base:string, private headers?:Record<string,string>){}
  async test(){ const r=await fetch(this.base,{ method:"HEAD"}).catch(()=>null); return !!r; }
  async run(req:DSReq){
    const url = new URL(req.query, this.base);
    Object.entries(req.params||{}).forEach(([k,v])=> url.searchParams.set(k,String(v)));
    const r = await fetch(url.toString(), { headers:this.headers }); 
    if (!r.ok) throw new Error(`REST ${r.status}`); 
    return r.json();
  }
}
