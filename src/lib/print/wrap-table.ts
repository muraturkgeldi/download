type Col = { w:number; key:string };
type Row = Record<string,any>;

function wrapText(s:string, colW:number, measure:(s:string)=>number){
  const words = String(s??"").split(/\s+/);
  const lines:string[]=[]; let cur="";
  for (const w of words){
    const t = cur? cur+" "+w : w;
    if (measure(t) <= colW) cur=t;
    else { if(cur) lines.push(cur); cur = (measure(w)<=colW)? w : w.slice(0, Math.max(1, Math.floor(colW/8)))+"…"; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function paginateWrapped(rows:Row[], cols:Col[], ctx:{pageH:number; top:number; bottom:number; lineH:number; headerH:number; footerH:number}, measure:(s:string)=>number){
  const usable = ctx.pageH - (ctx.top + ctx.bottom + ctx.headerH + ctx.footerH);
  const pages: Row[][] = [];
  let curPage: Row[] = []; let used = 0;

  for (const r of rows){
    // satırın kaç satır (wrap) tutacağını hesapla
    const linesPerCol = cols.map(c=> wrapText(String(r[c.key]??""), c.w, measure).length);
    const rowHeight = Math.max(...linesPerCol) * ctx.lineH;
    if (used + rowHeight > usable){
      pages.push(curPage); curPage = []; used = 0;
    }
    curPage.push(r); used += rowHeight;
  }
  if (curPage.length) pages.push(curPage);
  return pages;
}
