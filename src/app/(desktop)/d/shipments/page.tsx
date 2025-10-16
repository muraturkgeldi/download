"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import Link from "next/link";
import { app } from "@/lib/firebase/config";
import { composeLabel } from "@/lib/label/compose";
import { useAppStore } from "@/hooks/useAppStore";
import { useOrgSettings } from "@/hooks/useOrgSettings";


export default function ShipmentsPage(){
  const [rows,setRows]=useState<any[]>([]);
  const org = useOrgSettings(); // Assuming this provides org details like name, address
  
  useEffect(()=> onSnapshot(query(collection(db,"shipments"), orderBy("createdAt","desc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);

  async function close(id:string){
    const call = httpsCallable(getFunctions(app), "closeShipment");
    await call({ shipmentId:id });
    alert("Sevkiyat kapatıldı");
  }

  async function printCarrier(r:any, carrier:string){
    const ip = localStorage.getItem("printer_ip") || prompt("Yazıcı IP");
    if (!ip) return;
    
    const ctx = {
      SHIP_ID: r.id, 
      TRACK: r.trackingNumber || 'N/A',
      FROM_NAME: (org as any)?.name || 'WMS Inc.', 
      FROM_ADDR1: (org as any)?.address || '123 Main St',
      FROM_POSTAL: (org as any)?.postalCode || '12345',
      TO_NAME: r.customer || 'Customer', 
      TO_ADDR1: r.address || '456 Destination Ave',
      TO_POSTAL: r.postalCode || '54321',
      WEIGHT: String(r.weight||"1kg")
    };
    
    const templateId = `carrier:${carrier.toLowerCase()}_pkg`; // Convention
    try {
      const out = await composeLabel(templateId, ctx);
      await fetch("/api/print/queue", { method:"POST", body: JSON.stringify({ ...out, printerIp: ip }) });
      alert(`${carrier} etiketi kuyruğa eklendi.`);
    } catch (e: any) {
      alert(`Etiket oluşturma hatası: ${e.message}`);
    }
  }

  return (
    <div className="p-3 text-sm">
      <div className="text-lg font-semibold mb-2">Sevkiyatlar</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">ID</th><th>Durum</th><th>Oluşturan</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.id}</td>
                <td className="text-center">{r.status}</td>
                <td className="text-center">{r.by || "-"}</td>
                <td className="px-2 py-1 text-right space-x-2">
                  <button onClick={()=>printCarrier(r, 'UPS')} className="px-2 py-1 rounded bg-white/10">UPS Etiketi</button>
                  <button onClick={()=>printCarrier(r, 'DHL')} className="px-2 py-1 rounded bg-white/10">DHL Etiketi</button>
                  <Link className="px-2 py-1 rounded bg-white/10" href={`/api/shipments/${r.id}/label`} target="_blank">PDF</Link>
                  {r.status!=="closed" && <button onClick={()=>close(r.id)} className="px-2 py-1 rounded bg-emerald-600">Kapat</button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="px-3 py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
