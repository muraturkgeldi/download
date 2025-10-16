"use client";
import { useEffect, useState } from "react";
import { pendingCount, flush } from "@/lib/offlineQueue";

export default function OfflineBadge(){
  const [cnt,setCnt] = useState(0);
  const [on,setOn] = useState<boolean>(true);

  async function refresh(){ setCnt(await pendingCount()); }
  useEffect(()=>{ refresh(); const t = setInterval(refresh, 2000); return ()=>clearInterval(t); },[]);
  useEffect(()=>{ if (typeof navigator!=="undefined") setOn(navigator.onLine); const h=()=>setOn(navigator.onLine); window.addEventListener("online",h); window.addEventListener("offline",h); return ()=>{ window.removeEventListener("online",h); window.removeEventListener("offline",h);} },[]);

  if (cnt===0 && on) return null;
  return (
    <button onClick={()=>flush()} className={`text-xs px-2 py-0.5 rounded ${on? "bg-white/10":"bg-amber-700"}`} title="Offline kuyruğu">
      {on? "Kuyruk": "OFFLINE"}{cnt? `:${cnt}`:""}
    </button>
  );
}
