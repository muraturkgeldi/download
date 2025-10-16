"use client";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function PrinterSelect({ value, onChange }:{ value?:string; onChange:(id:string)=>void }){
  const [list,setList]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{
    const s=await getDocs(collection(db,"printers"));
    setList(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  })(); },[]);
  return (
    <select value={value} onChange={e=>onChange(e.target.value)} className="px-3 py-2 rounded bg-white/10">
      <option value="">Yazıcı seç</option>
      {list.map(p=> <option key={p.id} value={p.id}>{p.name} • {p.connection?.type}</option>)}
    </select>
  );
}
