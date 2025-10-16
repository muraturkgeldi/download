"use client";
import { useEffect, useRef } from "react";

/** Ultra hafif sparkline (canvas) — props.data: sayılar dizisi */
export default function Spark({ data, w=140, h=40 }:{ data:number[]; w?:number; h?:number }){
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c = ref.current; if(!c) return; const ctx=c.getContext("2d")!;
    c.width=w; c.height=h; ctx.clearRect(0,0,w,h);
    if (!data?.length) return;
    const min=Math.min(...data), max=Math.max(...data); const span=max-min||1;
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth=2; ctx.beginPath();
    data.forEach((v,i)=>{
      const x = (i/(data.length-1))*w;
      const y = h - ((v-min)/span)*h;
      i? ctx.lineTo(x,y) : ctx.moveTo(x,y);
    });
    ctx.stroke();
  },[data,w,h]);
  return <canvas ref={ref} className="opacity-90"/>;
}
