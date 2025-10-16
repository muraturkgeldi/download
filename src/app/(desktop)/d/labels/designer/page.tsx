"use client";
import { useEffect, useRef, useState } from "react";

type Item = { id:string; t:"text"|"barcode"|"qr"|"rect"; x:number;y:number; w?:number;h?:number; s?:number; v?:string; z?:number };
type Guide = { x?:number; y?:number; type:"v"|"h" };

const GRID = 4;
const dpi=203;
const mm2px = (mm:number)=> Math.round((mm/25.4)*dpi);
const presets = [
  { key:"A6P", name:"A6 Portrait", w:mm2px(105), h:mm2px(148) },
  { key:"A6L", name:"A6 Landscape", w:mm2px(148), h:mm2px(105) },
  { key:"A7P", name:"A7 Portrait", w:mm2px(74),  h:mm2px(105) },
  { key:"A7L", name:"A7 Landscape", w:mm2px(105), h:mm2px(74) },
];


export default function Designer(){
  const [items,setItems]=useState<Item[]>([
    { id:"t1", t:"text", x:40, y:60, s:32, v:"{{consignee}}", z: 1 },
    { id:"b1", t:"barcode", x:40, y:120, h:80, v:"{{SERIAL}}", z: 0 },
  ]);
  const [sel,setSel]=useState<string[]>([]);
  const [drag,setDrag]=useState<{dx:number,dy:number}|null>(null);
  const [guides,setGuides]=useState<Guide[]>([]);
  const [page,setPage]=useState(presets[0]);
  const pageW=page.w, pageH=page.h;
  const [zoom,setZoom]=useState(1);
  const [pan,setPan]=useState({x:0,y:0});
  const ZMIN=0.5, ZMAX=4;
  const [unit,setUnit]=useState<"px"|"mm">("px");

  useEffect(()=>{ const s=localStorage.getItem("label.page"); if (s) setPage(JSON.parse(s)); },[]);
  function applyPreset(p:any){
    setPage(p);
    localStorage.setItem("label.page", JSON.stringify(p));
  }


  const toUnit = (px:number)=> unit==="px" ? px : Math.round(px*25.4/dpi);

  const snap = (n:number)=> Math.round(n / GRID) * GRID;

  function edges(it:Item){
    return { l:it.x, r:(it.x+(it.w??200)), t:it.y, b:(it.y+(it.h??(it.s??24))) , cx: it.x+((it.w??200)/2), cy: it.y+((it.h??(it.s??24))/2) };
  }
  
  const SNAP_T = 6;
  function snapToObjects(x:number,y:number,selfIds:string[]){
    const others = items.filter(i=> !selfIds.includes(i.id));
    let sx=x, sy=y; let g:Guide[]=[];
    const take=(a:number,b:number)=> Math.abs(a-b)<=SNAP_T;
    const meBB = { w:sel.length === 1 ? items.find(i=>i.id===sel[0])?.w ?? 200 : 200, h:sel.length === 1 ? items.find(i=>i.id===sel[0])?.h ?? 24 : 24 };
  
    for (const o of others){
      const e = edges(o);
      if (take(x, e.l))      { sx=e.l;      g.push({x:e.l, type:"v"}); }
      if (take(x+(meBB.w/2), e.cx)) { sx=e.cx-(meBB.w/2); g.push({x:e.cx, type:"v"}); }
      if (take(x+meBB.w, e.r))      { sx=e.r-meBB.w; g.push({x:e.r, type:"v"}); }
      if (take(y, e.t))      { sy=e.t;      g.push({y:e.t, type:"h"}); }
      if (take(y+(meBB.h/2), e.cy)) { sy=e.cy-(meBB.h/2); g.push({y:e.cy, type:"h"}); }
      if (take(y+meBB.h, e.b))      { sy=e.b-meBB.h; g.push({y:e.b, type:"h"}); }
    }
    setGuides(g);
    return { sx, sy };
  }

  function onCanvasMouseDown(e:React.MouseEvent<HTMLDivElement>){
    if ((e.target as HTMLElement).closest("[data-handle='item']")){ return; }
    setSel([]);
    if (e.button===1 || e.shiftKey){ setPanning({ sx:e.clientX, sy:e.clientY, px:pan.x, py:pan.y }); }
  }

  function onItemMouseDown(e:React.MouseEvent, id:string){
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey) {
      setSel(s=> s.includes(id)? s.filter(x=>x!==id) : [...s,id]);
    } else {
      if (!sel.includes(id)) {
        setSel([id]);
      }
    }
    setDrag({ dx: e.nativeEvent.offsetX, dy: e.nativeEvent.offsetY });
  }

  function onCanvasMouseMove(e:React.MouseEvent<HTMLDivElement>){
    if (panning) { onMouseMovePan(e); return; }
    if (!drag || sel.length===0) return;
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const currentX = (e.clientX - rect.left) / zoom - pan.x / zoom;
    const currentY = (e.clientY - rect.top) / zoom - pan.y / zoom;
    
    const initialItem = items.find(it => it.id === sel[0]);
    if (!initialItem) return;

    const baseItemX = currentX - drag.dx;
    const baseItemY = currentY - drag.dy;
    
    const { sx, sy } = snapToObjects(snap(baseItemX), snap(baseItemY), sel);
    
    const deltaX = sx - initialItem.x;
    const deltaY = sy - initialItem.y;

    setItems(prev=> prev.map(it=> {
      if (sel.includes(it.id)){
        return {...it, x: it.x + deltaX, y: it.y + deltaY };
      }
      return it;
    }));
  }

  function onCanvasMouseUp(){ setDrag(null); setGuides([]); setPanning(null); }

  function bringForward(){ setItems(prev=>{
    const maxZ = Math.max(0, ...prev.map(p=>p.z||0));
    return prev.map(p=> sel.includes(p.id)? {...p, z: maxZ + 1} : p);
  });}
  function sendBackward(){ setItems(prev=> prev.map(p=> sel.includes(p.id)? {...p, z:Math.max(0,(p.z||0)-1)} : p));}

  function bbox(ids:string[]){
    const selItems = items.filter(i=> ids.includes(i.id));
    if (selItems.length === 0) return { L:0,T:0,R:0,B:0,W:0,H:0 };
    const xs=selItems.map(i=>i.x), ys=selItems.map(i=>i.y);
    const ws=selItems.map(i=>i.w??200), hs=selItems.map(i=>i.h??(i.s??24));
    const L=Math.min(...xs), T=Math.min(...ys);
    const R=Math.max(...selItems.map((i,idx)=> xs[idx]+ws[idx]));
    const B=Math.max(...selItems.map((i,idx)=> ys[idx]+hs[idx]));
    return { L,T,R,B, W:R-L, H:B-T };
  }
  
  const align = {
    left: ()=> setItems(p=>{ const b=bbox(sel); return p.map(i=> sel.includes(i.id)? {...i, x:b.L}: i ); }),
    right:()=> setItems(p=>{ const b=bbox(sel); return p.map(i=> sel.includes(i.id)? {...i, x:b.R-(i.w??200)}: i ); }),
    hcenter:()=> setItems(p=>{ const b=bbox(sel); return p.map(i=> sel.includes(i.id)? {...i, x:b.L + (b.W - (i.w??200))/2}: i ); }),
    top: ()=> setItems(p=>{ const b=bbox(sel); return p.map(i=> sel.includes(i.id)? {...i, y:b.T}: i ); }),
    bottom:()=> setItems(p=>{ const b=bbox(sel); return p.map(i=> sel.includes(i.id)? {...i, y:b.B-(i.h??(i.s??24))}: i ); }),
    vcenter:()=> setItems(p=>{ const b=bbox(sel); return p.map(i=> sel.includes(i.id)? {...i, y:b.T + (b.H - (i.h??(i.s??24)))/2}: i ); }),
  };
  
  function distribute(dir:"h"|"v"){
    const selItems = items.filter(i=> sel.includes(i.id)).sort((a,b)=> dir==="h"? a.x-b.x : a.y-b.y);
    if (selItems.length<3) return;
    const b = bbox(sel);
    const total = selItems.reduce((s,i)=> s + (dir==="h"? (i.w??200):(i.h??(i.s??24))), 0);
    const gaps = (dir==="h"? b.W : b.H) - total;
    const step = gaps / (selItems.length-1);
    let cursor = dir==="h"? b.L : b.T;
    setItems(p=> p.map(i=>{
      const selItem = selItems.find(x => x.id === i.id);
      if (!selItem) return i;
      
      const pos = cursor; 
      cursor += (dir==="h" ? (selItem.w??200) : (selItem.h??(selItem.s??24))) + step;
      return dir==="h"? {...i, x: Math.round(pos)} : {...i, y: Math.round(pos)};
    }));
  }

  function toZPL(){
    let z="^XA^LH0,0";
    for(const it of items.sort((a,b)=>(a.z||0)-(b.z||0))){
      if (it.t==="text") z += `^FO${it.x},${it.y}^A0N,${it.s||24},${it.s||24}^FD${it.v||""}^FS`;
      if (it.t==="barcode") z += `^FO${it.x},${it.y}^BCN,${it.h||80},Y,N,N^FD${it.v||""}^FS`;
      if (it.t==="qr") z += `^FO${it.x},${it.y}^BQN,2,6^FDQA,${it.v||""}^FS`;
      if (it.t==="rect") z += `^FO${it.x},${it.y}^GB${it.w||100},${it.h||30},2,B,0^FS`;
    }
    z += "^XZ"; return z;
  }

  function onWheel(e:React.WheelEvent){
    if (!e.ctrlKey) return; // Ctrl+scroll → zoom
    e.preventDefault();
    const rect=(e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const mx = e.clientX - rect.left - pan.x;
    const my = e.clientY - rect.top  - pan.y;
    const z = Math.min(ZMAX, Math.max(ZMIN, zoom * (e.deltaY<0? 1.1 : 0.9)));
    // zoom merkezini koru
    setPan({ x: pan.x - mx*(z-zoom)/zoom, y: pan.y - my*(z-zoom)/zoom });
    setZoom(z);
  }

  const [panning,setPanning]=useState<null|{sx:number;sy:number;px:number;py:number}>(null);
  function onMouseMovePan(e:React.MouseEvent){ if (!panning) return; setPan({ x: panning.px + (e.clientX-panning.sx), y: panning.py + (e.clientY-panning.sy) }); }
  function onMouseUpPan(){ setPanning(null); }

  function Rulers(){
    const stepPx = unit==="px" ? 50 : Math.round(dpi/10/2.54*10); // ~10mm
    const ticksX = Array.from({length: Math.floor(pageW/stepPx)+1}, (_,i)=> i*stepPx);
    const ticksY = Array.from({length: Math.floor(pageH/stepPx)+1}, (_,i)=> i*stepPx);
    return (
      <>
        <div className="absolute left-6 top-0 h-6 w-full bg-white/10" style={{ transform: `scale(${zoom}) translate(${pan.x/zoom}px, ${pan.y/zoom}px)`, transformOrigin: '0 0' }}>
          {ticksX.map(x=> <div key={x} className="absolute top-0 border-r border-white/30" style={{left:x, height: "100%"}}>
            <div className="text-[10px] px-1 select-none">{toUnit(x)}</div>
          </div>)}
        </div>
        <div className="absolute left-0 top-6 w-6 h-full bg-white/10" style={{ transform: `scale(${zoom}) translate(${pan.x/zoom}px, ${pan.y/zoom}px)`, transformOrigin: '0 0' }}>
          {ticksY.map(y=> <div key={y} className="absolute left-0 border-b border-white/30" style={{top:y, width: "100%"}}>
            <div className="text-[10px] -rotate-90 origin-bottom-left select-none absolute" style={{left: 20, top: y}}>{toUnit(y)}</div>
          </div>)}
        </div>
      </>
    );
  }
  
  function MeasureOverlay({ it }:{ it:Item }){
    return (
      <>
        {/* genişlik etiketi */}
        <div className="absolute" style={{ left: it.x, top: it.y - 16, width: (it.w??200) }}>
          <div className="mx-auto w-max text-[10px] bg-black/70 text-white px-1 rounded">{toUnit(it.w??200)} {unit}</div>
          <div className="h-2 border-l border-r border-black/50"/>
        </div>
        {/* yükseklik etiketi */}
        <div className="absolute" style={{ left: it.x - 22, top: it.y, height: (it.h??(it.s??24)) }}>
          <div className=" -rotate-90 origin-bottom-left text-[10px] bg-black/70 text-white px-1 rounded absolute bottom-0 left-full">{toUnit(it.h??(it.s??24))} {unit}</div>
          <div className="w-2 border-t border-b border-black/50 h-full"/>
        </div>
      </>
    );
  }

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="flex gap-2 flex-wrap">
        <button onClick={()=>setItems([...items,{id:crypto.randomUUID(),t:"text",x:50,y:50,s:24,v:"TEXT"}])} className="px-2 py-1 rounded bg-white/10">+ Text</button>
        <button onClick={()=>setItems([...items,{id:crypto.randomUUID(),t:"barcode",x:50,y:100,h:80,v:"123456"}])} className="px-2 py-1 rounded bg-white/10">+ Barcode</button>
        <button onClick={()=>setItems([...items,{id:crypto.randomUUID(),t:"qr",x:50,y:160,v:"HELLO"}])} className="px-2 py-1 rounded bg-white/10">+ QR</button>
        <button onClick={()=>setItems([...items,{id:crypto.randomUUID(),t:"rect",x:40,y:240,w:520,h:2}])} className="px-2 py-1 rounded bg-white/10">+ Line</button>
        <button onClick={bringForward} className="px-2 py-1 rounded bg-white/10">Öne Al</button>
        <button onClick={sendBackward} className="px-2 py-1 rounded bg-white/10">Arkaya Gönder</button>
        <button onClick={()=> {
          const z = toZPL();
          navigator.clipboard.writeText(z);
          alert("ZPL kopyalandı ✓");
        }} className="px-2 py-1 rounded bg-emerald-600">ZPL’yi Kopyala</button>
      </div>

      <div className="flex gap-2">
        <button onClick={align.left} className="text-xs px-2 py-1 rounded bg-white/10">Align L</button>
        <button onClick={align.hcenter} className="text-xs px-2 py-1 rounded bg-white/10">Align C</button>
        <button onClick={align.right} className="text-xs px-2 py-1 rounded bg-white/10">Align R</button>
        <button onClick={align.top} className="text-xs px-2 py-1 rounded bg-white/10">Align T</button>
        <button onClick={align.vcenter} className="text-xs px-2 py-1 rounded bg-white/10">Align M</button>
        <button onClick={align.bottom} className="text-xs px-2 py-1 rounded bg-white/10">Align B</button>
        <button onClick={()=>distribute("h")} className="text-xs px-2 py-1 rounded bg-white/10">Distribute H</button>
        <button onClick={()=>distribute("v")} className="text-xs px-2 py-1 rounded bg-white/10">Distribute V</button>
      </div>

      <div className="mt-2 flex items-center gap-2 text-xs">
        <select value={page.key} onChange={e=> applyPreset(presets.find(p=>p.key===e.target.value))} className="px-2 py-1 rounded bg-white/10">
          {presets.map(p=><option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        <span>Cetvel birimi:</span>
        <button onClick={()=>setUnit("px")} className={`px-2 py-1 rounded ${unit==="px"?"bg-emerald-700":"bg-white/10"}`}>px</button>
        <button onClick={()=>setUnit("mm")} className={`px-2 py-1 rounded ${unit==="mm"?"bg-emerald-700":"bg-white/10"}`}>mm</button>
        <button onClick={()=>setZoom(z=>Math.max(ZMIN, z*0.9))} className="px-2 py-1 rounded bg-white/10">-</button>
        <div>{Math.round(zoom*100)}%</div>
        <button onClick={()=>setZoom(z=>Math.min(ZMAX, z*1.1))} className="px-2 py-1 rounded bg-white/10">+</button>
        <button onClick={()=>{ setZoom(1); setPan({x:0,y:0}); }} className="px-2 py-1 rounded bg-white/10">Reset</button>
        <span className="opacity-60">Panning: orta tuş veya Shift+drag • Zoom: Ctrl+Scroll</span>
      </div>
      
      <div className="relative overflow-hidden rounded-xl border border-white/10 mt-2" style={{ width: pageW + 24, height: pageH + 24 }}
        onWheel={onWheel} onMouseDown={(e)=>{if(e.button===1||e.shiftKey) setPanning({sx:e.clientX, sy:e.clientY, px:pan.x, py:pan.y})}} onMouseMove={onMouseMovePan} onMouseUp={onMouseUpPan}>
        <div className="absolute" style={{ left: 24, top: 24 }}>
          <Rulers/>
          <div data-canvas onMouseDown={onCanvasMouseDown} onMouseMove={onCanvasMouseMove} onMouseUp={onCanvasMouseUp}
              className="relative bg-white" style={{ width: pageW, height: pageH, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0" }}>
              <svg width="100%" height="100%" className="absolute inset-0 opacity-20 pointer-events-none">
                <defs>
                  <pattern id="grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
                    <path d={`M ${GRID} 0 L 0 0 0 ${GRID}`} fill="none" stroke="gray" strokeWidth="0.5"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
              <svg className="pointer-events-none absolute inset-0">
                {guides.map((g,i)=> g.type==="v"
                  ? <line key={"gv"+i} x1={g.x} y1={0} x2={g.x} y2={pageH} stroke="#10b981" strokeDasharray="4 4"/>
                  : <line key={"gh"+i} x1={0} y1={g.y} x2={pageW} y2={g.y} stroke="#10b981" strokeDasharray="4 4"/>
                )}
              </svg>

          {items.sort((a,b)=>(a.z||0)-(b.z||0)).map(it=>(
            <div key={it.id} data-handle="item" onMouseDown={(e)=>onItemMouseDown(e,it.id)}
                className={`absolute cursor-move ${sel.includes(it.id)?"outline outline-2 outline-emerald-400":""}`}
                style={{ left:it.x, top:it.y, zIndex: it.z||0 }}>
              {it.t==="text" && <div className="text-black" style={{fontSize:`${it.s||24}px`}}>{it.v}</div>}
              {it.t==="barcode" && <div className="w-[200px] h-[80px] bg-black/10 grid place-items-center text-[10px] text-black/60">BARCODE {it.v}</div>}
              {it.t==="qr" && <div className="w-[96px] h-[96px] bg-black/10 grid place-items-center text-[10px] text-black/60">QR {it.v}</div>}
              {it.t==="rect" && <div className="bg-black" style={{width:it.w||100,height:it.h||2}}/>}
            </div>
          ))}
          {sel.length === 1 && <MeasureOverlay it={items.find(i=>i.id===sel[0])!} />}
        </div>
        </div>
      </div>
    </div>
  );
}
