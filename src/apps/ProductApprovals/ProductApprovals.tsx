"use client";
import { collection, onSnapshot, orderBy, query, updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";

export default function ProductApprovals(){
  const [rows, setRows] = useState<any[]>([]);
  useEffect(()=> onSnapshot(
    query(collection(db,"product_suggestions"), orderBy("at","desc")),
    s=> setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })))
  ),[]);

  async function approve(r:any){
    const call = httpsCallable(getFunctions(), "addBarcodeUnique");
    await call({ sku:r.sku, barcode:r.value });
    await updateDoc(doc(db,"product_suggestions", r.id), { status:"approved", decidedAt: new Date() });
  }
  async function reject(id:string){
    await updateDoc(doc(db,"product_suggestions", id), { status:"rejected", decidedAt: new Date() });
  }

  return (
    <div className="p-3 text-sm">
      <div className="font-medium mb-2">Ürün Barkod Onay Kuyruğu</div>
      <div className="rounded-2xl border border-white/10 overflow-auto max-h-[75vh]">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th>Zaman</th><th>SKU</th><th>Öneri</th><th>Durum</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.at?.toDate?.()?r.at.toDate().toLocaleString():"-"}</td>
                <td className="px-2">{r.sku}</td>
                <td className="px-2">{r.value}</td>
                <td className="px-2">{r.status||"pending"}</td>
                <td className="px-2">
                  <button onClick={()=>approve(r)} disabled={r.status!=="pending"} className="px-2 py-1 rounded bg-emerald-600 disabled:bg-emerald-900/60">Onay</button>
                  <button onClick={()=>reject(r.id)} disabled={r.status!=="pending"} className="ml-2 px-2 py-1 rounded bg-rose-700 disabled:bg-rose-900/60">Red</button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="py-6 text-center text-white/60">Öneri yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
