"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { slotScore } from "@/lib/slotting";

export default function SlottingWindow(){
  const [balance,setBalance]=useState<any[]>([]);
  const [done,setDone]=useState<any[]>([]);
  const [abc,setABC]=useState<Record<string,"A"|"B"|"C">>({});
  useEffect(()=>{(async()=>{
    const b=await getDocs(collection(db,"stock_balance"));
    setBalance(b.docs.map(d=>d.data()));
    const p=await getDocs(query(collection(db,"picking_tasks"), where("status","==","done")));
    setDone(p.docs.map(d=>d.data()));
    // abc sınıfları ürünlerden/rapordan doldurulmuş varsayım (yoksa tümünü B kabul et)
  })();},[]);

  const velocity = useMemo(()=>{
    const map:Record<string,number>={};
    done.forEach(x=>{ map[x.sku]=(map[x.sku]||0)+Number(x.qty||0); });
    return map; // 30g varsayalım
  },[done]);

  const candidates = useMemo(()=>{
    // Her SKU için mevcut lokasyonlar ve skorları
    const perSku: Record<string, {loc:string;qty:number}[]> = {};
    balance.forEach(b=>{
      const sku=b.sku, loc=b.loc||"ANY";
      perSku[sku]=perSku[sku]||[];
      perSku[sku].push({loc, qty:Number(b.qty||0)});
    });
    const rows: any[] = [];
    Object.entries(perSku).forEach(([sku,locs])=>{
      locs.forEach(l=>{
        const sc = slotScore(sku, l.loc, { abc: abc[sku]||"B", velocity: velocity[sku]||0 });
        rows.push({ sku, loc:l.loc, qty:l.qty, score:sc.score, reasons:sc.reasons.join("/") });
      });
    });
    return rows.sort((a,b)=>b.score-a.score);
  },[balance, velocity, abc]);

  return (
    <div className="p-3 text-sm">
      <div className="font-medium mb-2">Slot Önerileri (yüksek skor = pick-face adayı)</div>
      <div className="max-h-[75vh] overflow-auto rounded-2xl border border-white/10">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th>SKU</th><th>Lokasyon</th><th>Qty</th><th>Skor</th><th>Neden</th></tr></thead>
          <tbody>
            {candidates.map((r,i)=>(
              <tr key={i} className="border-t border-white/10">
                <td className="px-2">{r.sku}</td><td className="px-2">{r.loc}</td><td className="px-2">{r.qty}</td>
                <td className="px-2">{r.score}</td><td className="px-2">{r.reasons}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-white/60 mt-2">Not: En yüksek skorlar “pick-face” için adaydır. Adayı seçip min/max tanımlayacağız.</div>
    </div>
  );
}
