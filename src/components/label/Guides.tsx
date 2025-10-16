"use client";
export default function Guides({ w, h, safe=10, trim=2 }:{ w:number; h:number; safe?:number; trim?:number }){
  return (
    <svg className="absolute inset-0 pointer-events-none" width={w} height={h}>
      {/* Trim (kırpma toleransı) */}
      <rect x={trim} y={trim} width={w-2*trim} height={h-2*trim} fill="none" stroke="rgba(255,0,0,.35)" strokeDasharray="4 3"/>
      {/* Safe area */}
      <rect x={safe} y={safe} width={w-2*safe} height={h-2*safe} fill="none" stroke="rgba(0,255,0,.3)"/>
      {/* orta hedef çizgileri */}
      <line x1={w/2} y1={0} x2={w/2} y2={h} stroke="rgba(255,255,255,.15)"/>
      <line x1={0} y1={h/2} x2={w} y2={h/2} stroke="rgba(255,255,255,.15)"/>
    </svg>
  );
}
