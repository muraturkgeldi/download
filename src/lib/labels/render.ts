import { renderConditional } from './conditional';
import { renderVars } from './vars';
import { applyStyleBlocks, applyStyleCommands } from './style';

// Söz dizimi:
//   {{KEY}}                        -> normal
//   {{UPPER:KEY}}                 -> UPPER
//   {{LOWER:KEY}}                 -> LOWER
//   {{TRIM:KEY}}                  -> TRIM
//   {{PAD:KEY,2,0}}               -> sol pad (genişlik=2, karakter="0")
//   {{DATE:ts,YYYY-MM-DD}}        -> ts (Date, ms, ISO) -> format

const DATE_FMT = (d: Date, fmt: string) => {
  const z = (n:number, w=2)=>String(n).padStart(w,"0");
  return fmt
    .replace(/YYYY/g, String(d.getFullYear()))
    .replace(/MM/g, z(d.getMonth()+1))
    .replace(/DD/g, z(d.getDate()))
    .replace(/HH/g, z(d.getHours()))
    .replace(/mm/g, z(d.getMinutes()))
    .replace(/ss/g, z(d.getSeconds()));
};

function getVal(data:Record<string,any>, key:string){
  const v = data[key];
  return (v === undefined || v === null) ? "" : v;
}

export function renderTemplate(tpl: string, data: Record<string, any>) {
  let processedTpl = tpl;
  
  // Pipeline:
  const ctx = { payload: data, env: { siteId: "MAIN" } };
  processedTpl = renderConditional(processedTpl, ctx);
  processedTpl = renderVars(processedTpl, ctx);
  processedTpl = applyStyleCommands(processedTpl, ctx);
  processedTpl = applyStyleBlocks(processedTpl);

  // 2) Koşullu bloklar: {{#key}} ... {{/key}}
  processedTpl = processedTpl.replace(/\{\{\#\s*([A-Za-z0-9_]+)\s*\}\}([\s\S]*?)\{\{\/\s*\1\s*\}\}/g,
    (_m, key, inner) => {
      const v = getVal(data, key);
      const on = !(v === "" || v === false || v === null || v === undefined || (Array.isArray(v)&&v.length===0));
      return on ? inner : "";
    });

  // 4) Düz placeholder'lar {{key}}
  processedTpl = processedTpl.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (_m, key)=> String(getVal(data, key)));

  return processedTpl;
}

export function renderBatch(tpl:string, data:any, opts?:{ seq?:()=>string; idx?:number; count?:number }){
  const local = { ...data };
  if (opts?.seq) local["SERIAL"] = opts.seq();        // {{SERIAL}}
  if (opts?.idx!==undefined) local["SEQ"] = (opts.idx+1); // {{SEQ}} 1..N
  if (opts?.count!==undefined) local["TOTAL"] = opts.count; // {{TOTAL}}
  return renderTemplate(tpl, local);
}
