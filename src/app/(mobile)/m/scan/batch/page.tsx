"use client";
import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { queueScan } from "@/lib/offlineScanQueue";

export default function BatchScan(){
  const videoRef = useRef<HTMLVideoElement>(null);
  const [list,setList]=useState<{val:string; ok:boolean}[]>([]);
  const [target,setTarget]=useState<number>(10);
  const [needStable,setNeedStable]=useState(3); // ardışık
  const [last,setLast]=useState<string>(""); const [buf,setBuf]=useState<string[]>([]);
  const [hint,setHint]=useState(""); const [running,setRunning]=useState(false);

  useEffect(()=>{ if(!running) return;
    const reader = new BrowserMultiFormatReader();
    const videoEl = videoRef.current;
    if (!videoEl) return;
    
    reader.decodeFromVideoDevice(undefined, videoEl, (res,err)=>{
      if (res){
        const txt = res.getText();
        setBuf(prev=>{
          const arr = (prev[0]===txt)? [txt, ...prev].slice(0,needStable) : [txt];
          if (arr.length===needStable){
            setList(p=> {
              if (p.length < target) {
                 const newList = [{val:txt, ok:true}, ...p];
                 setHint(`${newList.length}/${target}`); 
                 navigator.vibrate?.(30);
                 return newList;
              }
              return p;
            });
          }
          return arr;
        });
        setLast(txt);
      }
    });
    return ()=> reader.reset();
  },[running,needStable,target]);

  async function commitAll(){
    for (const it of list) await queueScan({ type:"SERIAL", value: it.val, ctx:{ batch:true }});
    setList([]); setHint("Kuyruğa yazıldı (offline).");
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Toplu Tarama</div>
      <video ref={videoRef} className="w-full rounded-xl border border-white/10" playsInline muted />
      <div className="grid grid-cols-3 gap-2">
        <input type="number" value={target} onChange={e=>setTarget(+e.target.value)} className="px-2 py-1 rounded bg-white/10" placeholder="Hedef adet"/>
        <input type="number" value={needStable} onChange={e=>setNeedStable(+e.target.value)} className="px-2 py-1 rounded bg-white/10" placeholder="Stabilite"/>
        <button onClick={()=>setRunning(s=>!s)} className={`px-2 py-1 rounded ${running?"bg-rose-700":"bg-emerald-700"}`}>{running?"Durdur":"Başlat"}</button>
      </div>
      <div className="text-xs opacity-70">{hint}</div>
      <div className="rounded-xl border border-white/10 max-h-56 overflow-auto">
        {list.map((x,i)=> <div key={i} className="px-2 py-1 border-b border-white/10 font-mono">{x.val}</div>)}
      </div>
      <div className="flex gap-2">
        <button onClick={commitAll} className="px-3 py-2 rounded bg-white/10">Kuyruğa Yaz</button>
        <button onClick={()=>setList([])} className="px-3 py-2 rounded bg-white/10">Temizle</button>
      </div>
    </div>
  );
}
