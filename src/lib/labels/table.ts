type Cell = { key:string; w:number; align?:"L"|"C"|"R" };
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

export function layoutTable(rows:Row[], cols:Cell[], opts:{x:number;y:number; lineH:number; maxH:number; zebra?:boolean; measure:(s:string)=>number}){
  const { x,y,lineH,maxH,measure } = opts; const out:any[]=[]; let yy=y; let pageBreakAt:number[]=[];
  for (let r=0;r<rows.length;r++){
    const row=rows[r];
    const colLines = cols.map(c=> wrapText(String(row[c.key]??""), c.w, measure));
    const h = Math.max(...colLines.map(a=>a.length))*lineH;
    if (yy + h > y + maxH){ pageBreakAt.push(out.length); yy=y; }
    out.push({ y:yy, h, colLines }); yy += h;
  }
  return { blocks: out, pageBreakAt };
}
