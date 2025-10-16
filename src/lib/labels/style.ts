import { evalExpr } from "./conditional";

export function applyStyleBlocks(zpl:string){
  // {{b}}..{{/b}}  → ^FWN + ^A0B / ^A0N (örnek) → pratikte aktif font satırında bold varyant yoksa ^GB ile kalın taklidi atlayabiliriz.
  return zpl
    .replace(/\{\{b\}\}/g, "^FWN")  // örnek placeholder: gerçek bold için önceden seçili font varyantını kullan
    .replace(/\{\{\/b\}\}/g, "");
}
export function applyStyleCommands(zpl:string, ctx:any){
  // ${style if payload.vip set "SCALE:1.2,SHIFTY:-8"} ... ${style reset}
  const re = /\$\{style\s+if\s+([^}]+)\s+set\s+"([^"]+)"\}/g;
  zpl = zpl.replace(re, (_, expr, spec)=>{
    if (!evalExpr(expr, ctx)) return "";
    const kv = Object.fromEntries(spec.split(",").map((p:any)=>p.split(":").map((s:string)=>s.trim())));
    const cmds:string[]=[];
    if (kv.SCALE){ const s=parseFloat(kv.SCALE); cmds.push(`^BY,,${Math.round(2*s)}`); } // örnek: barkod kalınlığı
    if (kv.SHIFTY){ const y=parseInt(kv.SHIFTY); cmds.push(`^FO+0,${y}`); }              // relative Y shift
    if (kv.BOLD==="1" || kv.BOLD==="true"){ cmds.push("^STB"); }                        // (cihaza göre değişir; placeholder)
    return cmds.join("\n");
  });
  return zpl.replace(/\$\{style\s+reset\}/g, "^STN"); // normal
}
