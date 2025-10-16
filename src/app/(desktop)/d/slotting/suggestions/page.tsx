"use client";
import { collection, onSnapshot, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function ReslotList(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"reslot_suggestions"), s=> setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  async function createWO(r:any){
    await addDoc(collection(db,"work_orders"),{
      sku:r.sku, qty:r.qty, moveFrom:r.from, moveTo:r.to, kind:"RESLOT",
      plannedStart:new Date(), plannedEnd:new Date(Date.now()+2*3600e3), resource:"FORK-1"
    });
  }
  return (
    <div className="p-4 text-sm space-y-2">
      <div className="text-lg font-semibold">Re-slotting Önerileri</div>
      {rows.map(r=>(
        <div key={r.id} className="border border-white/10 rounded-xl p-3 flex items-center justify-between">
          <div className="text-xs">SKU <b>{r.sku}</b> • {r.qty} adet • {r.from} → {r.to}</div>
          <button onClick={()=>createWO(r)} className="px-3 py-1 bg-emerald-600 rounded">WO Oluştur</button>
        </div>
      ))}
    </div>
  );
}
