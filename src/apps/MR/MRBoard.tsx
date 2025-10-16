"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";

export default function MRBoard(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(
    query(collection(db,"material_requests"), orderBy("code","desc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})))
  ),[]);

  async function convert(mrId:string){
    const call = httpsCallable(getFunctions(), "mrToPicking");
    const res:any = await call({ mrId });
    alert(`Wave: ${res.data.waveId} oluşturuldu`);
  }

  async function convertOptimized(mrId:string){
    try {
      const call = httpsCallable(getFunctions(), "mrToWaveOptimized");
      const res:any = await call({ mrId });
      alert(`Optimize Wave: ${res.data.waveId} (${res.data.tasks} görev)`);
    } catch (e:any) {
      alert(`Hata: ${e.message}`);
    }
  }


  return (
    <div className="p-3 text-sm space-y-2">
      <div className="font-medium">Malzeme Talepleri</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5">
            <tr><th className="px-2 py-1 text-left">Kod</th><th>Durum</th><th>Satır</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.code}</td>
                <td>{r.status}</td>
                <td>{(r.lines||[]).length}</td>
                <td className="px-2 py-1 space-x-2">
                  <button onClick={()=>convert(r.id)} className="px-2 py-1 rounded bg-amber-700">Picking’e Çevir</button>
                  <button onClick={()=>convertOptimized(r.id)} className="px-2 py-1 rounded bg-teal-600">Optimize Wave</button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-white/60">Talep yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
