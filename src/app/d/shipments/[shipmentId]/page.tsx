"use client";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";
import { useToast } from "@/hooks/use-toast";
import { humanizeCarrierError } from "@/lib/carrier/errors";


export default function ShipmentDetail({ params }:{ params:{ id:string } }){
  const [ship, setShip] = useState<any>(null);
  const { toast } = useToast();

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

  async function verifyWithCarrier(sh: any) {
    if (!sh.carrier || !sh.id || !sh.barcode) {
      toast({ title: "Eksik Bilgi", description: "Taşıyıcı, sevkiyat ID ve barkod gerekli.", variant: "destructive"});
      return;
    }
    const fn = httpsCallable(getFunctions(app),"verifyShipmentWithCarrier");
    const v:any = await fn({ carrier: sh.carrier, shipmentId: sh.id, barcode: sh.barcode }).then(r=> (r.data as any));
    if (!v.ok) {
      toast({ title: "Doğrulama Hatası", description: humanizeCarrierError(v.code), variant: "destructive"});
    } else {
      setShip((prev:any)=> ({ ...prev, tracking:v.tracking, trackUrl:v.url, carrierOk:v.ok }));
      toast({ title: "Başarılı", description: "Taşıyıcı doğrulaması tamamlandı."});
    }
  }
  
  async function requeuePrints(shipmentId: string) {
    const fn = httpsCallable(getFunctions(app), "requeueManifestPrints");
    try {
        const r:any = await fn({ manifestId: shipmentId });
        toast({ title: "Başarılı", description: `Yeniden sıraya alındı: ${r.data.count} iş` });
    } catch(e:any) {
        toast({ title: "Hata", description: e.message, variant: "destructive" });
    }
  }


  if (!ship) return <div className="p-4">Yükleniyor...</div>;

  return (
    <div className="p-3 text-sm space-y-3">
      <h2 className="text-lg font-semibold">Sevkiyat: {ship.id}</h2>
      <div>Durum: {ship.status}</div>
      <div>Müşteri: {ship.customer || "-"}</div>
       <div className="flex flex-wrap gap-2">
            <button onClick={()=>resendToAccounting(ship)} className="px-3 py-2 rounded bg-amber-600">
                Muhasebeye Tekrar Gönder
            </button>
             <button onClick={()=>verifyWithCarrier(ship)} className="px-3 py-2 rounded bg-blue-600">
                Taşıyıcıda Doğrula
            </button>
            <button onClick={() => requeuePrints(ship.id)} className="px-3 py-2 rounded bg-indigo-600">
                Yeniden Sıraya Al
            </button>
            <a href={`/api/reports/bulk`} target="_blank" rel="noreferrer" className="px-3 py-2 rounded bg-gray-600">
                Toplu Rapor (ZIP)
            </a>
       </div>
        {ship.trackUrl && (
            <a href={ship.trackUrl} target="_blank" rel="noreferrer" className="text-blue-400 underline">
                Takip No: {ship.tracking}
            </a>
        )}
      <pre className="text-xs whitespace-pre-wrap bg-black/20 p-2 rounded-lg">
        {JSON.stringify(ship, null, 2)}
      </pre>
    </div>
  );
}
