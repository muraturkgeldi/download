export function sha1Hex(s:string){
  // tarayıcıda:
  // const buf = new TextEncoder().encode(s); const d = await crypto.subtle.digest("SHA-1", buf);
  // Node'da:
  const { createHash } = require("crypto");
  return createHash("sha1").update(s).digest("hex");
}
export function signBundle(bundle:any){
  const { template, assets } = bundle;
  const core = JSON.stringify({ template:{ name:template?.name, version:template?.version }, assets: (assets||[]).map((a:any)=>({name:a.name,version:a.version})) });
  return sha1Hex(core);
}
