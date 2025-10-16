"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import SyncCenter from "@/components/SyncCenter";

export default function OpsDashboard() {
  const [picking, setPicking] = useState<any[]>([]);
  const [putaway, setPutaway] = useState<any[]>([]);
  const [ledger, setLedger]   = useState<any[]>([]);
  const [since, setSince] = useState<string>(()=> new Date(Date.now()-7*864e5).toISOString().slice(0,10)); // son 7 gün

  useEffect(() => {
    const off1 = onSnapshot(collection(db,"picking_tasks"), s => setPicking(s.docs.map(d=>({id:d.id,...(d.data() as any)}))));
    const off2 = onSnapshot(collection(db,"putaway_tasks"), s => setPutaway(s.docs.map(d=>({id:d.id,...(d.data() as any)}))));
    const off3 = onSnapshot(query(collection(db,"stock_ledger")), s => setLedger(s.docs.map(d=>({id:d.id,...(d.data() as any)}))));
    return () => { off1(); off2(); off3(); };
  }, []);

  const kpi = useMemo(() => {
    const today = new Date().toISOString().slice(0,10);
    const donePick = picking.filter(x=>x.status==="done");
    const donePut  = putaway.filter(x=>x.status==="done");
    const inProg   = picking.filter(x=>x.status==="in_progress").length + putaway.filter(x=>x.status==="in_progress").length;
    const pend     = picking.filter(x=>x.status==="pending").length + putaway.filter(x=>x.status==="pending").length;

    const sinceTs = new Date(since).getTime();
    const lMoves = ledger.filter(x => new Date(x.at?.toDate?.() ? x.at.toDate() : x.at).getTime() >= sinceTs);
    const totalIn  = lMoves.filter(x=>Number(x.qty)>0).reduce((s,x)=>s+Number(x.qty),0);
    const totalOut = lMoves.filter(x=>Number(x.qty)<0).reduce((s,x)=>s+Math.abs(Number(x.qty)),0);

    // kişi başı throughput
    const byUser: Record<string, number> = {};
    donePick.concat(donePut).forEach(x=>{
      const u = x.assignedTo || "unassigned";
      byUser[u] = (byUser[u]||0) + Number(x.qty||0);
    });
    const perUser = Object.entries(byUser).sort((a,b)=>b[1]-a[1]).slice(0,5);

    // bugünün tamamlananları
    const todayDone = [...donePick, ...donePut].filter(x => (x.date || "").startsWith(today))
                                               .reduce((s,x)=>s+Number(x.qty||0),0);

    return { pend, inProg, donePick: donePick.length, donePut: donePut.length, totalIn, totalOut, perUser, todayDone };
  }, [picking, putaway, ledger, since]);
  
  const dailyTrend = useMemo(() => {
      const map: Record<string, number> = {};
      const all = [...picking, ...putaway].filter(x=>x.status==="done");
      all.forEach(x=>{
        const d = x.date || new Date().toISOString().slice(0,10);
        map[d] = (map[d]||0) + Number(x.qty||0);
      });
      return Object.entries(map).sort().map(([date, qty])=>({ date, qty }));
    }, [picking, putaway]);

    const sla = useMemo(()=>{
        const done = picking.concat(putaway).filter(x=>x.status==="done");
        const breached = done.filter(x=>x.slaBreached).length;
        const avgSec = done.length ? Math.round(done.reduce((s,x)=>s+Number(x.durationSec||0),0)/done.length) : 0;
        return { breached, avgSec };
    }, [picking, putaway]);


  return (
    <div className="w-full h-full p-4 text-sm space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card title="Bekleyen" value={kpi.pend} />
        <Card title="Devam Eden" value={kpi.inProg} />
        <Card title="Tamamlanan Picking" value={kpi.donePick} />
        <Card title="Tamamlanan Putaway" value={kpi.donePut} />
      </div>

       <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
         <Card title="SLA İhlali (adet)" value={sla.breached} />
         <Card title="Ort. Süre (sn)" value={sla.avgSec} />
       </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="font-medium">Stok Hareketleri Özeti</div>
            <input type="date" value={since} onChange={e=>setSince(e.target.value)}
                   className="ml-auto bg-white/5 border border-white/10 rounded px-2 py-1"/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Card title="Giriş (qty)" value={kpi.totalIn} />
            <Card title="Çıkış (qty)" value={kpi.totalOut} />
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">İlk 5 (Kişi başı qty)</div>
          <table className="w-full text-xs">
            <thead className="text-white/70"><tr className="[&>th]:text-left"><th>Kullanıcı</th><th className="text-right">Qty</th></tr></thead>
            <tbody>
              {kpi.perUser.map(([u,v])=>(
                <tr key={u} className="border-t border-white/10">
                  <td>{u}</td><td className="text-right">{v}</td>
                </tr>
              ))}
              {!kpi.perUser.length && <tr><td colSpan={2} className="py-4 text-center text-white/60">Veri yok</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 p-3">
        <div className="font-medium mb-2">Bugün Tamamlanan Qty (Toplam)</div>
        <div className="text-3xl font-bold">{kpi.todayDone}</div>
        <div className="text-xs text-white/60 mt-1">Picking + Putaway toplam miktar</div>
      </div>
      
       <div className="rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">Tamamlanan Miktar Trend (Son 30 Gün)</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={dailyTrend}>
              <XAxis dataKey="date" tick={{fontSize:10}}/>
              <YAxis width={40}/>
              <Tooltip />
              <Line type="monotone" dataKey="qty" stroke="#10b981" strokeWidth={2} dot={false}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      <SyncCenter />
    </div>
  );
}

function Card({title, value}:{title:string; value:number}) {
  return (
    <div className="rounded-2xl border border-white/10 p-3">
      <div className="text-xs text-white/60">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
