export function evalExpr(expr:string, ctx:any){
  try{
    // Sadece güvenli alan: payload, env
    const safe = { payload: ctx.payload, env: ctx.env };
    // Basit evaluator
    // eslint-disable-next-line no-new-func
    const fn = new Function("payload","env", `return (${expr});`);
    return !!fn(safe.payload, safe.env);
  }catch{ return false; }
}

export function renderConditional(body:string, ctx:any){
  // ${if ...} ... ${else} ... ${end}
  const re = /\$\{if\s+([^}]+)\}([\s\S]*?)(?:\$\{else\}([\s\S]*?))?\$\{end\}/g;
  return body.replace(re, (_, expr, yes, no) => evalExpr(String(expr), ctx) ? (yes||"") : (no||""));
}
