"use client";
import { doc, getDoc } from "firebase/firestore";
import { db, app } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import Tour from "@/components/Tour";
import HelpMenu from "@/components/HelpMenu";
import { Loader2 } from "lucide-react";

type Appr = { by?:string; at?:any };
type EOD = { status?:string; approvals?:Record<"lead"|"manager",Appr> };

export default function EODPage(){
  const [eod,setEod]=useState<EOD|null>(null);
  const [err,setErr]=useState<string>("");
  const [code,setCode]=useState("");
  const [busy, setBusy] = useState(false);

  async function load(){
    const day = new Date().toISOString().slice(0,10);
    const s = await getDoc(doc(db,"eod", day));
    setEod( s.exists()? (s.data() as any) : { status:"open" } );
  }
  useEffect(()=>{ load(); },[]);

  async function printApproval(role:"lead"|"manager"){
    setErr("");
    setBusy(true);
    try {
      const fn = getFunctions(app);
      const create:any = await httpsCallable(fn,"eodCreateApprovalToken")({ day: new Date().toISOString().slice(0,10), role });
      const ip = localStorage.getItem("printer_ip") || prompt("Yazıcı IP");
      if (!ip) return;
      await fetch("/api/print/approval-label", { method:"POST", body: JSON.stringify({ sessionId: "__EOD__", role, code: create.data.code, printerIp: ip }) });
    } catch (e: any) {
      setErr(String(e?.message||e));
    } finally {
      setBusy(false);
    }
  }

  async function verify(){
    setErr("");
    setBusy(true);
    try{
      const fn = getFunctions(app);
      await httpsCallable(fn,"eodVerifyApprovalToken")({ code: code.trim() });
      setCode("");
      await load();
      alert("EOD onayı alındı ✓");
    }catch(e:any){
      setErr(String(e?.message||e));
    } finally {
      setBusy(false);
    }
  }
  
  async function closeEOD() {
    setErr("");
    setBusy(true);
    try {
      const fn = getFunctions(app);
      await httpsCallable(fn, "closeEOD")();
      await load();
      alert("EOD başarıyla kapatıldı.");
    } catch(e:any) {
      setErr(String(e?.message||e));
    } finally {
      setBusy(false);
    }
  }


  return (
    <div className="p-4 text-sm space-y-3">
        <Tour id="eod_v1" steps={[
            { selector:"#eod-status",  title:"Durum & Onaylar", text:"Lead ve Manager onayları gerektiğinde burada görünür." },
            { selector:"#eod-lead",    title:"Lead Onayı",      text:"Lead için QR üret ve tarat." },
            { selector:"#eod-manager", title:"Manager Onayı",   text:"Manager için QR üret ve tarat." },
            { selector:"#eod-close",   title:"Kapat",           text:"İki onay tamamlanınca EOD’yi kapat." }
        ]}/>
        <HelpMenu tourIds={["eod_v1"]}/>
      <div className="text-lg font-semibold">EOD — Gün Sonu</div>

      <div className="rounded-2xl border border-white/10 p-3 flex items-center gap-2 flex-wrap" id="eod-status">
        {eod ? (
            <>
                <div>Durum: <b>{eod.status||"open"}</b></div>
                <div className={`px-2 py-0.5 rounded-full text-xs ${eod.approvals?.lead?"bg-emerald-700":"bg-white/10"}`}>Lead {eod.approvals?.lead?"✓":""}</div>
                <div className={`px-2 py-0.5 rounded-full text-xs ${eod.approvals?.manager?"bg-emerald-700":"bg-white/10"}`}>Manager {eod.approvals?.manager?"✓":""}</div>
                <button id="eod-lead" onClick={()=>printApproval("lead")} disabled={busy} className="px-3 py-2 rounded bg-white/10 disabled:opacity-50">Lead QR</button>
                <button id="eod-manager" onClick={()=>printApproval("manager")} disabled={busy} className="px-3 py-2 rounded bg-white/10 disabled:opacity-50">Manager QR</button>
                <input id="eod-code" value={code} onChange={e=>setCode(e.target.value)} onKeyDown={e=>e.key==="Enter"&&verify()}
                       placeholder="Onay Kodu" className="px-2 py-1 rounded bg-white/10 w-28 text-xs"/>
                <button onClick={verify} disabled={busy} className="px-3 py-2 rounded bg-emerald-600 disabled:opacity-50">
                    {busy && <Loader2 className="animate-spin mr-2"/>} Onayı Doğrula
                </button>
            </>
        ): (
            <Loader2 className="animate-spin" />
        )}
        {err && <span className="text-xs text-amber-400">{err}</span>}
      </div>
      
       <button id="eod-close" onClick={closeEOD} className="px-3 py-2 rounded bg-red-800 disabled:opacity-50" disabled={busy || eod?.status === 'closed'}>
        {busy && <Loader2 className="animate-spin mr-2"/>} EOD Kapat
      </button>

      <div className="text-xs opacity-70">Not: EOD kapanmadan manifest/etiket üretimi engellenir (409 koruması).</div>
    </div>
  );
}
