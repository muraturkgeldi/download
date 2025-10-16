"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, getDocs } from "firebase/firestore";
import { scanAssetNamesFromBody } from "@/lib/labels/scan-assets";

export default function AssetDeps(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{
    const t = await getDocs(collection(db,"label_templates"));
    const deps:any = {}; // name → [templates]
    t.docs.forEach(d=>{
      const r:any=d.data(); const used=scanAssetNamesFromBody(r.body||"");
      used.forEach((nm)=>{ deps[nm]=deps[nm]||[]; deps[nm].push({ id:d.id, name:r.name, version:r.version }); });
    });
    setRows(Object.entries(deps).map(([name, list]:any)=>({ name, count:list.length, list })));
  })(); },[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Asset Bağımlılıkları</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Asset</th><th>Şablon Sayısı</th><th>Şablonlar</th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.name} className="border-t border-white/10">
                <td className="px-2 py-1 font-mono">{r.name}</td>
                <td className="text-center">{r.count}</td>
                <td className="px-2 py-1">{r.list.map((x:any)=>`${x.name} v${x.version}`).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
