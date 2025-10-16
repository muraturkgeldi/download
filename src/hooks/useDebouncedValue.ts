"use client";
import { useEffect, useState } from "react";
export function useDebouncedValue<T>(v:T, ms=200){ const [x,setX]=useState(v);
  useEffect(()=>{ const t=setTimeout(()=>setX(v), ms); return ()=>clearTimeout(t); },[v,ms]);
  return x;
}
