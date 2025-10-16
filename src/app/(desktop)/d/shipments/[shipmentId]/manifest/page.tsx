"use client";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Manifest({ params }:{params:{shipmentId:string}}){
  const [rows,setRows]=useState<any[]|null>(null);
  const [msg,setMsg]=useState("");

  async function ensureEODClosed(){
    const today = new Date().toISOString().slice(0,10);
    const e = await getDoc(doc(db,"eod", today));
    if (!e.exists() || (e.data() as any).status!=="closed"){
      throw new Error("EOD_NOT_CLOSED");
    }
  }

  async function load(){
    setMsg("");
    try{
      await ensureEODClosed();
      const packs = await getDocs(query(collection(db,"packages"), where("shipmentId","==", params.shipmentId)));
      const out:any[]=[];
      for (const p of packs.docs){
        const ps = await getDocs(query(collection(db,"package_lines"), where("packageId","==", p.id)));
        ps.docs.forEach(l=> out.push({ pkg:p.id, code:(p.data() as any).code, sku:(l.data() as any).sku, qty:(l.data() as any).qty }));
      }
      setRows(out);
    }catch(e:any){
      if (String(e.message).includes("EOD_NOT_CLOSED")){
        setMsg("Gün sonu (EOD) kapatılmadan manifest üretemezsiniz. Lütfen EOD sayfasından iki onayı alın ve kapatın.");
      }else{
        setMsg("Bir hata oluştu.");
      }
    }
  }

  useEffect(()=>{ load(); },[]);

  function dlJSON(){
    if (!rows) return;
    const blob=new Blob([JSON.stringify(rows,null,2)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`manifest_${params.shipmentId}.json`; a.click();
  }
  function dlCSV(){
    if (!rows) return;
    const head="pkg,code,sku,qty\n"; const body=(rows||[]).map(r=>`${r.pkg},${r.code},${r.sku},${r.qty}`).join("\n");
    const blob=new Blob([head+body],{type:"text/csv"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`manifest_${params.shipmentId}.csv`; a.click();
  }


  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Manifest — {params.shipmentId}</div>
      
      {msg && <div className="text-xs text-amber-400 bg-amber-900/30 p-3 rounded-lg">{msg}</div>}

      {rows && (
        <>
          <div className="flex gap-2">
            <button onClick={dlJSON} className="px-3 py-2 rounded bg-white/10">JSON</button>
            <button onClick={dlCSV}  className="px-3 py-2 rounded bg-white/10">CSV</button>
          </div>
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Paket</th><th>Kod</th><th>SKU</th><th>Qty</th></tr></thead>
              <tbody>{(rows||[]).map((r,i)=>(
                <tr key={i} className="border-t border-white/10">
                  <td className="px-2 py-1">{r.pkg}</td><td className="text-center">{r.code}</td>
                  <td className="text-center">{r.sku}</td><td className="text-center">{r.qty}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}