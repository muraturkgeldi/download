"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, onSnapshot, query, orderBy, limit, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line } from "recharts";
import { exportBalanceXLSX } from "@/lib/xlsxExport";

type Balance = { sku:string; loc?:string|null; qty:number };
type Product = { sku:string; name?:string; };

function ReportArchive(){
  const [items,setItems]=useState<any[]>([]);
  useEffect(()=>{
    const q = query(collection(db,"task_audit"), where("action","==","dailyReports"), orderBy("at","desc"), limit(10));
    const off = onSnapshot(q, snap => {
      const arr = snap.docs.map(d=>d.data());
      setItems(arr);
    });
    return ()=>off();
  },[]);
  return (
    <div className="card rounded-2xl border border-white/10 p-3 text-sm">
      <div className="font-medium mb-2">Rapor Arşivi</div>
      <ul className="space-y-1">
        {items.map((item,i)=>(
          <li key={i} className="text-xs">
            {item.at?.toDate().toLocaleDateString()} &nbsp;
            <a href={item.data?.balanceUrl} target="_blank" rel="noreferrer" className="underline text-accent">Bakiye (XLSX)</a>
            <a href={item.data?.slaUrl} target="_blank" rel="noreferrer" className="ml-2 underline text-accent">SLA İhlalleri (CSV)</a>
          </li>
        ))}
      </ul>
    </div>
  );
}


export default function ReportsWindow(){
  const [bal, setBal] = useState<Balance[]>([]);
  const [prods, setProds] = useState<Product[]>([]);

  useEffect(()=>{ (async ()=>{
    const b = await getDocs(collection(db,"stock_balance"));
    setBal(b.docs.map(d=>({ ...(d.data() as any) })));
    const p = await getDocs(collection(db,"products"));
    setProds(p.docs.map(d=>({ ...(d.data() as any) })));
  })(); }, []);

  const totalQty = useMemo(()=> bal.reduce((s,x)=>s+x.qty,0), [bal]);
  
  const spread = useMemo(()=>{
    const m = new Map<string, Set<string>>();
    bal.forEach(b=>{
      const s = m.get(b.sku) || new Set<string>();
      s.add(String(b.loc||"ANY"));
      m.set(b.sku, s);
    });
    return Array.from(m.entries()).map(([sku, set])=>({ sku, locCount: set.size})).sort((a,b)=>b.locCount - a.locCount).slice(0,20);
  }, [bal]);

  const topSkuByQty = useMemo(() => {
     const agg = new Map<string, {sku:string; qty:number}>();
     bal.forEach(b=>{
      const cur = agg.get(b.sku) || { sku:b.sku, qty:0 };
      cur.qty += Number(b.qty||0);
      agg.set(b.sku, cur);
    });
    return Array.from(agg.values()).sort((a,b)=>b.qty - a.qty).slice(0,15);
  }, [bal]);

  return (
    <div className="w-full h-full p-3 text-sm space-y-4">
      <div className="flex justify-between items-start">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="card rounded-2xl border border-white/10 p-3">
            <div className="text-xs text-muted">Toplam Stok Adedi</div>
            <div className="text-2xl font-semibold">{totalQty.toLocaleString("tr-TR")}</div>
          </div>
          <div className="card rounded-2xl border border-white/10 p-3">
            <div className="text-xs text-muted">Benzersiz SKU</div>
            <div className="text-2xl font-semibold">{prods.length}</div>
          </div>
          <div className="card rounded-2xl border border-white/10 p-3">
            <div className="text-xs text-muted">Lokasyon Sayısı</div>
            <div className="text-2xl font-semibold">{bal.map(b=>b.loc).filter(Boolean).length}</div>
          </div>
        </div>
        <button onClick={()=>exportBalanceXLSX(bal)} className="px-3 py-2 rounded bg-white/10 hover:bg-white/20">XLSX İndir</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="card rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">Adet Bazlı Top 15 SKU</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topSkuByQty}>
              <XAxis dataKey="sku" tick={{fontSize:10}} interval={0}/>
              <YAxis/>
              <Tooltip />
              <Bar dataKey="qty" fill="var(--accent)"/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">SKU Başına Lokasyon Adedi (Top 20)</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={spread}>
              <XAxis dataKey="sku" tick={{fontSize:10}} interval={0}/>
              <YAxis/>
              <Tooltip />
              <Bar dataKey="locCount" fill="var(--accent)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="card rounded-2xl border border-white/10 p-3">
            <div className="font-medium mb-2">Canlı Loglar (son 10)</div>
        </div>
        <ReportArchive />
      </div>

    </div>
  );
}
