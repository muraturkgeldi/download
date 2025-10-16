"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";


export default function ShipmentDetail({ params }:{ params:{ id:string } }){
  const [ship, setShip] = useState<any>(null);
  useEffect(()=>{ (async()=>{
    const s = await getDoc(doc(db, "shipments", params.id));
    if (s.exists()) setShip({ id: s.id, ...(s.data() as any) });
  })(); }, [params.id]);

  async function resendToAccounting(sh:any){
    const res = await fetch("/api/ship/resend-accounting", {
      method:"POST",
      body: JSON.stringify({ shipmentId: sh.id })
    });
    if(res.ok) alert("Muhasebeye tekrar gönderildi ✓"); else alert("Gönderilemedi");
  }

  if (!ship) return <div className="p-4">Yükleniyor...</div>;

  return (
    <div className="p-3 text-sm space-y-3">
      <h2 className="text-lg font-semibold">Sevkiyat: {ship.id}</h2>
      <div>Durum: {ship.status}</div>
      <div>Müşteri: {ship.customer || "-"}</div>
      <button onClick={()=>resendToAccounting(ship)} className="px-3 py-2 rounded bg-amber-600">
        Muhasebeye Tekrar Gönder
      </button>
      <pre className="text-xs whitespace-pre-wrap bg-black/20 p-2 rounded-lg">
        {JSON.stringify(ship, null, 2)}
      </pre>
    </div>
  );
}
