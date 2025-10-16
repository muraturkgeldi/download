"use client";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function ReceivingWindow(){
  const [rows,setRows]=useState<any[]>([]);
  const { toast } = useToast();

  useEffect(()=> onSnapshot(collection(db,"receivings"), s=>setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  
  async function confirm(id:string){
    try {
        const call = httpsCallable(getFunctions(), "confirmReceiving");
        await call({ receivingId:id });
        toast({ title: "Başarılı", description: "Mal kabul onaylandı ve yerleştirme görevleri oluşturuldu."});
    } catch(e: any) {
        toast({ title: "Hata", description: e.message, variant: "destructive" });
    }
  }

  return <div className="w-full h-full p-3 text-sm">
    <div className="font-medium mb-2">Receiving</div>
    <table className="w-full text-xs">
      <thead className="bg-white/5"><tr><th>Kod</th><th>Durum</th><th></th></tr></thead>
      <tbody>
        {rows.map(r=>(
          <tr key={r.id} className="border-t border-white/10">
            <td className="px-2">{r.code||r.id}</td>
            <td className="px-2">{r.status||"-"}</td>
            <td className="px-2"><button onClick={()=>confirm(r.id)} disabled={r.status === 'received'} className="px-2 py-1 rounded bg-emerald-600 disabled:opacity-50">Confirm</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>;
}
