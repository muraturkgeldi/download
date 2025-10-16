"use client";
import { useEffect, useState } from "react";
export function SitePicker(){
  const [site,setSite]=useState<string>(()=> {
    if (typeof window !== "undefined") {
      return localStorage.getItem("siteId") || "MAIN";
    }
    return "MAIN";
  });
  
  useEffect(()=> {
    if (typeof window !== "undefined") {
      localStorage.setItem("siteId", site)
    }
  },[site]);

  return (
    <select value={site} onChange={e=>setSite(e.target.value)} className="px-2 py-1 rounded bg-white/10 text-xs">
      <option value="MAIN">MAIN</option><option value="TR-IST">TR-IST</option><option value="TR-IZM">TR-IZM</option>
    </select>
  );
}
