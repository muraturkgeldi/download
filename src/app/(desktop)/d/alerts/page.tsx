"use client";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Alerts(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"alerts"), orderBy("at","desc"), limit(100)),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))),[]);
  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Uyarılar</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Zaman</th><th>Tip</th><th>Özet</th></tr></thead>
          <tbody>
            {rows.flatMap((r:any,i:number)=> (r.outs||[]).map((o:any,j:number)=>(
              <tr key={`${i}-${j}`} className="border-t border-white/10">
                <td className="px-2 py-1">{r.at}</td>
                <td className="text-center">{o.type}</td>
                <td className="px-2 py-1">
                  <pre className="whitespace-pre-wrap">{JSON.stringify(o).slice(0,200)}{JSON.stringify(o).length>200?"…":""}</pre>
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
