type Row = Record<string,any>;
type PageCtx = { w:number; h:number; top:number; bottom:number; lineH:number; headerH:number; footerH:number };

export function paginate(rows:Row[], ctx:PageCtx){
  const usable = ctx.h - (ctx.top + ctx.bottom + ctx.headerH + ctx.footerH);
  const per = Math.max(1, Math.floor(usable / ctx.lineH));
  const pages: Row[][] = [];
  for (let i=0;i<rows.length;i+=per) pages.push(rows.slice(i, i+per));
  return { pages, per };
}
