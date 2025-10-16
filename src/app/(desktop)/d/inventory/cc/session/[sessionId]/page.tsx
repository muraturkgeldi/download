"use client";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { db, app } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useMemo, useState } from "react";
import Toggle from "@/components/Toggle";
import { can } from "@/lib/authz";

export default function CCSession({ params }:{ params:{ sessionId:string }}){
  const { sessionId } = params;
  const [rows,setRows]=useState<any[]>([]);
  const [sess,setSess]=useState<any>(null);
  const [openOnly,setOpenOnly]=useState(true);
  const [requireDouble,setRequireDouble]=useState(true);
  const [requireResolved,setRequireResolved]=useState(false);
  const [autoAdjust,setAutoAdjust]=useState(false);
  const [tol,setTol]=useState(0); // %
  const [msg,setMsg]=useState("");
  const [isAllowed, setIsAllowed] = useState(false);

  useEffect(() => {
    async function checkPermissions() {
      const allowed = (await can("edit:inventory").catch(()=>false)) || (await can("edit:cc").catch(()=>false));
      setIsAllowed(allowed);
    }
    checkPermissions();
  }, []);

  useEffect(()=>{ (async()=>{
    const s = await getDoc(doc(db,"cc_sessions", sessionId)); setSess(s.data());
    const q = openOnly
      ? query(collection(db,"cc_discrepancies"), where("sessionId","==", sessionId), where("resolved","==", false))
      : query(collection(db,"cc_discrepancies"), where("sessionId","==", sessionId));
    const d = await getDocs(q); setRows(d.docs.map(x=>({id:x.id, ...(x.data() as any)})));
  })(); },[sessionId, openOnly]);

  const vari = useMemo(()=> rows.reduce((a,r)=>a+Math.abs(Number(r.diff||0)),0),[rows]);

  async function closeSession(){
    setMsg("Kapatılıyor…");
    try {
        const fn = httpsCallable(getFunctions(app),"ccCloseSession");
        const r:any = await fn({ sessionId, requireDouble, requireResolved, autoAdjust, tolerancePct: Number(tol)||0, __opId:`CCCLOSE:${sessionId}` });
        setMsg(`Bitti • mismatch:${r.data.summary.mismatches} • adj:${r.data.summary.adjusted}`);
        const s = await getDoc(doc(db,"cc_sessions", sessionId)); setSess(s.data()); // refresh session
    } catch(e: any) {
        setMsg(`Hata: ${e.message}`);
    }
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="text-lg font-semibold">Cycle Count — Oturum {sessionId}</div>
         {sess?.sealed && <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-700 text-xs">Mühürlü</span>}
        <Toggle checked={openOnly} onChange={setOpenOnly} label="Sadece Açık Farklar" />
        <Toggle checked={requireDouble} onChange={setRequireDouble} label="Çift Sayım Zorunlu" />
        <Toggle checked={requireResolved} onChange={setRequireResolved} label="Kapanışta Hepsi Çözülsün" />
        <Toggle checked={autoAdjust} onChange={setAutoAdjust} label="Oto Telafi (cc_adj)" />
        <div className="flex items-center gap-1 ml-2">
          <span className="opacity-70 text-xs">% Tolerans</span>
          <input type="number" value={tol} onChange={e=>setTol(Number(e.target.value)||0)} className="w-16 px-2 py-1 rounded bg-white/10 text-xs" />
        </div>
        <button
          onClick={closeSession}
          disabled={!isAllowed || sess?.status==="closed"}
          className="px-3 py-2 rounded bg-emerald-600 disabled:opacity-40">
          Oturumu Kapat
        </button>
        {msg && <span className="text-xs opacity-80">{msg}</span>}
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr>
            <th className="px-2 py-1 text-left">Loc</th><th>SKU</th><th>Sys</th><th>A</th><th>B</th><th>Diff</th><th>Durum</th>
          </tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.loc}</td>
                <td className="text-center">{r.sku}</td>
                <td className="text-center">{r.sysQty}</td>
                <td className="text-center">{r.countA??"—"}</td>
                <td className="text-center">{r.countB??"—"}</td>
                <td className={`text-center ${Number(r.diff)>0?"text-emerald-400":Number(r.diff)<0?"text-rose-400":"opacity-60"}`}>{r.diff}</td>
                <td className="text-center">{r.resolved?"Kapalı":"Açık"}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="px-3 py-6 text-center opacity-60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="opacity-80 text-xs">Toplam mutlak fark: <b>{vari}</b></div>
    </div>
  );
}

    