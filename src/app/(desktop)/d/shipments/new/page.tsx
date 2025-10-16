"use client";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function ShipmentForm(){
  const [carrier,setCarrier] = useState("");
  const [rules,setRules] = useState<any>(null);
  const [consignee,setConsignee] = useState("");
  const [pieces,setPieces] = useState(1);

  useEffect(()=>{ (async()=>{
    if(!carrier) return setRules(null);
    const s = await getDocs(collection(db,"carrierRules"));
    const rule = s.docs.map(d=>({id:d.id,...(d.data() as any)})).find(r=>r.name===carrier);
    setRules(rule||null);
  })(); },[carrier]);

  function validate(){
    if(rules?.fields?.consignee?.required && !consignee)
      return alert("Alıcı zorunlu");
    if(rules?.requireInvoice)
      console.log("Fatura eklenmeli");
  }

  return (
    <div className="p-4 text-sm space-y-2">
      <input value={carrier} onChange={e=>setCarrier(e.target.value)} placeholder="Taşıyıcı (örn: MNG)" className="px-3 py-2 rounded bg-white/10"/>
      <input value={consignee} onChange={e=>setConsignee(e.target.value)} placeholder="Alıcı" className="px-3 py-2 rounded bg-white/10"/>
      <input type="number" value={pieces} onChange={e=>setPieces(Number(e.target.value))} placeholder="Parça sayısı" className="px-3 py-2 rounded bg-white/10"/>
      <button onClick={validate} className="px-3 py-2 rounded bg-emerald-600">Kaydet</button>
    </div>
  );
}
