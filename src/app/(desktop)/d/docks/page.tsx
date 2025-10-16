"use client";
import { collection, getDocs, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useRef, useState } from "react";
import Toggle from "@/components/Toggle";

type Appt = { id:string; dockId:string; from:string; to:string; status:string; late?:boolean };
type CapRow = { dockId:string; capacity:number; booked:number };

export default function DockPanel(){
  const [rows,setRows]=useState<Appt[]>([]);
  const [caps,setCaps]=useState<CapRow[]>([]);
  const [lateOnly,setLateOnly]=useState<boolean>(()=> localStorage.getItem("dock_late_only")==="1");
  const [live,setLive]=useState<boolean>(()=> localStorage.getItem("dock_live")==="1");
  const [showCap,setShowCap]=useState<boolean>(()=> localStorage.getItem("dock_cap")==="1");
  const tRef = useRef<any>(null);

  async function load(){
    const q = query(collection(db,"appointments"), orderBy("from","asc"));
    const s = await getDocs(q);
    const arr = s.docs.map(d=>({ id:d.id, ...(d.data() as any)})) as any as Appt[];
    const now = Date.now();
    arr.forEach(a=> a.late = (a.status==="scheduled") && (now - new Date(a.from).getTime() > 20*60000));
    setRows(lateOnly ? arr.filter(a=>a.late) : arr);

    // kapasite görünümü (org_settings.dock.capacity)
    if (showCap){
      const org = await getDocs(collection(db,"org_settings"));
      const main = org.docs.find(x=>x.id==="main")?.data() as any || {};
      const cap = main?.dock?.capacity || {};
      const caps:CapRow[] = Object.keys(cap).map(k=>({
        dockId:k,
        capacity: cap[k],
        booked: arr.filter(a=> a.dockId===k && a.status!=="canceled").length
      }));
      setCaps(caps);
    }else setCaps([]);
  }

  useEffect(()=>{ load(); },[lateOnly, showCap]);
  useEffect(()=>{
    localStorage.setItem("dock_late_only", lateOnly?"1":"0");
    localStorage.setItem("dock_live", live?"1":"0");
    localStorage.setItem("dock_cap", showCap?"1":"0");
    if (tRef.current){ clearInterval(tRef.current); tRef.current = null; }
    if (live){ tRef.current = setInterval(load, 10_000); }
    return ()=> tRef.current && clearInterval(tRef.current);
  },[lateOnly, live, showCap]);

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="flex items-center gap-2">
        <div className="text-lg font-semibold">Dock / Rampa Planlama</div>
        <Toggle checked={lateOnly} onChange={setLateOnly} label="Sadece Geç Gelenler" />
        <Toggle checked={live}     onChange={setLive}     label="Canlı Yenile (10sn)" />
        <Toggle checked={showCap}  onChange={setShowCap}  label="Kapasite Görünümü" />
      </div>

      {showCap && (
        <div className="rounded-2xl border border-white/10 p-3">
          <div className="font-semibold mb-2">Kapasite</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {caps.map(c=>(
              <div key={c.dockId} className="rounded-xl p-3 bg-white/5 flex items-center justify-between">
                <div>{c.dockId}</div>
                <div className={`${c.booked>c.capacity?"text-rose-400":"text-emerald-400"}`}>
                  {c.booked}/{c.capacity}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5">
            <tr><th className="px-2 py-1 text-left">Dock</th><th>From</th><th>To</th><th>Durum</th><th>Gecikme</th></tr>
          </thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.dockId}</td>
                <td className="text-center">{r.from?.slice(11,16)}</td>
                <td className="text-center">{r.to?.slice(11,16)}</td>
                <td className="text-center">{r.status}</td>
                <td className={`text-center ${r.late?"text-amber-400":"opacity-60"}`}>{r.late?"Geç":"-"}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-3 py-6 text-center opacity-60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}