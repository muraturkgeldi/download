"use client";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

type KPIs = { moves:number; picks:number; ships:number; docAvg:number; docCrit:number; todayShips:number };

export default function Dash(){
  const [kpi,setKpi]=useState<KPIs|null>(null);
  useEffect(()=>{ (async()=>{
    const now = new Date(); const from7 = new Date(now.getTime()-7*86400000);
    const from1 = new Date(now.setHours(0,0,0,0));
    // hareket (son 7 gün)
    const led7 = await getDocs(query(collection(db,"stock_ledger"), where("at",">=", from7 as any)));
    let moves=0, picks=0, ships=0;
    led7.forEach(d=>{
      moves++;
      const s = (d.data() as any).source||"";
      if (String(s).startsWith("pick")) picks++;
      if (String(s).startsWith("ship")) ships++;
    });

    // sevk (bugün)
    const ledToday = await getDocs(query(collection(db,"stock_ledger"), where("at",">=", from1 as any)));
    let todayShips=0; ledToday.forEach(d=>{ const s=(d.data() as any).source||""; if (String(s).startsWith("ship")) todayShips++; });

    // DOC (Days-of-Cover) — basit ortalama: stock_totals.pick / (son 7 gün günlük sevk)
    const tot = await getDocs(collection(db,"stock_totals"));
    let sumDoc=0, nDoc=0, crit=0;
    for (const t of tot.docs){
      const sku = t.id.toUpperCase();
      // 7 günlük sku sevki
      let shipped=0; led7.forEach(d=>{ const r:any=d.data(); if (String(r.sku).toUpperCase()===sku && String(r.source).startsWith("ship")) shipped += Math.abs(Number(r.qty||0)); });
      const daily = shipped/7;
      // PICK bakiyesi (yaklaşık)
      const balSnap = await getDocs(query(collection(db,"stock_balance"), where("sku","==", sku)));
      let pickQty=0; balSnap.forEach(b=>{ const r:any=b.data(); if (String(r.loc).toUpperCase().includes("PICK")) pickQty += Number(r.qty||0); });
      const doc = daily>0? pickQty/daily : Infinity;
      if (doc!==Infinity){ sumDoc+=doc; nDoc++; if (doc<3) crit++; }
    }
    setKpi({ moves, picks, ships, docAvg: nDoc? (sumDoc/nDoc): Infinity, docCrit: crit, todayShips });
  })(); },[]);

  if (!kpi) return <div className="p-3">Yükleniyor…</div>;
  return (
    <div className="p-6 grid grid-cols-3 gap-4 text-sm">
      <Card title="Hareket (7gün)" value={kpi.moves} />
      <Card title="Picking Hareketi (7gün)" value={kpi.picks} />
      <Card title="Sevk Hareketi (7gün)" value={kpi.ships} />
      <Card title="Bugünkü Sevk Satırı" value={kpi.todayShips} />
      <Card title="DOC Ortalama" value={kpi.docAvg===Infinity? "∞": kpi.docAvg.toFixed(1)} />
      <Card title="Kritik SKU (DOC<3)" value={kpi.docCrit} />
    </div>
  );
}
function Card({title,value}:{title:string;value:any}){
  return (
    <div className="rounded-2xl border border-white/10 p-4">
      <div className="text-xs opacity-80">{title}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}