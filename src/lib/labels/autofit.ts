type Measure = (text:string, font:{name:string; size:number})=>number;

export function autoFitSingleLine(text:string, boxW:number, font:{name:string; size:number}, measure:Measure, minSize=8){
  let size = font.size;
  while (size>minSize && measure(text, { ...font, size })>boxW) size-=1;
  return { size, wrapped:[text] };
}

export function autoFitMultiLine(text:string, box:{w:number; h:number}, font:{name:string; size:number}, lineH:number, measure:Measure, minSize=8){
  let size = font.size;
  const wrap = (s:string, w:number)=> {
    const words = s.split(/\s+/); const lines:string[]=[]; let cur="";
    for (const wv of words){
      const t = cur? cur+" "+wv : wv;
      if (measure(t, { ...font, size })<=w) cur=t;
      else { if (cur) lines.push(cur); cur=wv; }
    }
    if (cur) lines.push(cur);
    return lines;
  };
  while (size>minSize){
    const lines = wrap(text, box.w);
    if (lines.length*lineH <= box.h) return { size, wrapped:lines };
    size -= 1;
  }
  return { size:minSize, wrapped: [text.slice(0, Math.max(1, Math.floor((box.w*box.h)/(lineH*10))))+"…"] };
}

export function canvasMeasureFactory(ctx:CanvasRenderingContext2D, base="0"){ 
  return (t:string, font:{name:string; size:number})=>{ ctx.font = `${font.size}px ${font.name}, ${base}`; return ctx.measureText(t).width; };
}
