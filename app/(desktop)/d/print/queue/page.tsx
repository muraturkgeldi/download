
"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, onSnapshot, orderBy, query, limit, doc, deleteDoc } from "firebase/firestore";

export default function PrintQueue(){
  const [rows,setRows]=useState<any[]>([]);
  const [sel,setSel]=useState<string[]>([]);
  
  useEffect(()=> onSnapshot(query(collection(db,"print_queue"), orderBy("createdAt","desc"), limit(100)), s=>{
    setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }),[]);

  async function cancel(id:string){ await deleteDoc(doc(db,"print_queue",id)); }

  async function bulkAction(action:"cancel"|"retry"){
    if(!sel.length) return;
    // For retry, you'd typically have a server-side function to re-queue.
    // For cancel, we can delete directly.
    if (action === 'cancel') {
        const promises = sel.map(id => deleteDoc(doc(db, "print_queue", id)));
        await Promise.all(promises);
    }
    setSel([]);
  }

  function toggle(id:string){
    setSel(s => s.includes(id) ? s.filter(x=>x!==id) : [...s,id]);
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="flex items-center gap-2">
        <div className="text-lg font-semibold">Baskı Kuyruğu (canlı)</div>
        <button onClick={()=>bulkAction("cancel")} className="ml-auto px-2 py-1 rounded bg-rose-700 text-xs">Seçilenleri İptal</button>
        <button onClick={()=>bulkAction("retry")} className="px-2 py-1 rounded bg-emerald-700 text-xs">Seçilenleri Tekrarla</button>
      </div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5">
            <tr>
              <th className="w-8"><input type="checkbox" onChange={e => setSel(e.target.checked ? rows.map(r=>r.id) : [])}/></th>
              <th className="px-2 py-1 text-left">Yazıcı</th>
              <th>Durum</th>
              <th>Zaman</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="text-center"><input type="checkbox" checked={sel.includes(r.id)} onChange={()=>toggle(r.id)}/></td>
                <td className="px-2 py-1">{r.printer}</td>
                <td className={`text-center ${r.status==="error"?"text-rose-400": r.status==="done"?"text-emerald-400":"text-yellow-300"}`}>
                    {r.status}
                </td>
                <td className="px-2 py-1 text-center">{r.createdAt?.seconds ? new Date(r.createdAt.seconds*1000).toLocaleTimeString() : ""}</td>
                <td className="px-2 py-1 text-right">
                  {r.status==="pending" && <button onClick={()=>cancel(r.id)} className="text-red-400">İptal</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
