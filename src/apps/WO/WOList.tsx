"use client";
import { collection, onSnapshot, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function WOList(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"work_orders"), s=>setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);
  async function create(){
    const ref = await addDoc(collection(db,"work_orders"), {
      code:`WO-${Date.now()}`, status:"open", fgSku:"FG-1001", fgQty:10, wipLoc:"WIP", fgLoc:"FG",
      createdAt: new Date().toISOString()
    });
    alert("WO açıldı: "+ref.id);
  }
  return (
    <div className="p-3 text-sm">
      <div className="flex items-center mb-2"><div className="font-medium">Üretim Emirleri</div><button onClick={create} className="ml-auto px-2 py-1 rounded bg-amber-700">Yeni</button></div>
      <div className="space-y-1">{rows.map(r=><Link key={r.id} href={`/d/wo/${r.id}`} className="block px-3 py-2 rounded bg-white/5">{r.code} • {r.status}</Link>)}</div>
    </div>
  );
}
