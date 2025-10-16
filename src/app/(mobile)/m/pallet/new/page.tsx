"use client";
import { useState } from "react";
import { db } from "@/lib/firebase/config";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

export default function NewPallet(){
  const [cartons,setCartons]=useState(12);
  const [dims,setDims]=useState({ w:80, d:120, h:150 });
  const [gross,setGross]=useState(0); const [net,setNet]=useState(0);

  async function createAndPrint(){
    const ref = await addDoc(collection(db,"pallets"), {
      palletNo: "PLT-" + Date.now().toString(36).toUpperCase(),
      cartonCount: cartons, width:dims.w, depth:dims.d, height:dims.h, grossKg:gross, netKg:net, createdAt: serverTimestamp()
    });
    // Palet master etiketi bas (grid makrosu kullanan şablon)
    const res = await fetch("/api/labels/print/pallet",{ method:"POST", body: JSON.stringify({ palletId: ref.id }) });
    const j = await res.json(); alert(j.ok? "Basım gönderildi ✓" : "Hata: "+j.error);
  }

  return (
    <div className="p-3 space-y-2 text-sm">
      <div className="font-semibold text-base">Yeni Palet</div>
      <div className="grid grid-cols-2 gap-2">
        <label>Karton <input type="number" value={cartons} onChange={e=>setCartons(+e.target.value)} className="w-full px-2 py-1 rounded bg-white/10"/></label>
        <label>Genişlik(cm) <input type="number" value={dims.w} onChange={e=>setDims({...dims,w:+e.target.value})} className="w-full px-2 py-1 rounded bg-white/10"/></label>
        <label>Derinlik(cm) <input type="number" value={dims.d} onChange={e=>setDims({...dims,d:+e.target.value})} className="w-full px-2 py-1 rounded bg-white/10"/></label>
        <label>Yükseklik(cm) <input type="number" value={dims.h} onChange={e=>setDims({...dims,h:+e.target.value})} className="w-full px-2 py-1 rounded bg-white/10"/></label>
        <label>Net(kg) <input type="number" value={net} onChange={e=>setNet(+e.target.value)} className="w-full px-2 py-1 rounded bg-white/10"/></label>
        <label>Brüt(kg) <input type="number" value={gross} onChange={e=>setGross(+e.target.value)} className="w-full px-2 py-1 rounded bg-white/10"/></label>
      </div>
      <button onClick={createAndPrint} className="w-full px-3 py-2 rounded bg-emerald-600">Kaydet & Master Etiket Bas</button>
    </div>
  );
}
