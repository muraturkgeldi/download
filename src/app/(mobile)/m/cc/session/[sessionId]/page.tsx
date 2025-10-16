"use client";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useMemo, useState } from "react";
import { app } from "@/lib/firebase/config";

export default function MobileCC({ params }:{ params:{ sessionId:string }}){
  const { sessionId } = params;
  const fn = getFunctions(app);
  const [rows,setRows]=useState<any[]>([]);
  const [sess,setSess]=useState<any>(null);
  const [seal,setSeal]=useState<{code?:string, exp?:number}|null>(null);
  const [scan,setScan]=useState("");

  useEffect(()=>{ (async()=>{
    const s = await getDoc(doc(db,"cc_sessions", sessionId)); setSess(s.data());
    const d = await getDocs(query(collection(db,"cc_discrepancies"), where("sessionId","==", sessionId)));
    setRows(d.docs.map(x=>({id:x.id, ...(x.data() as any)})));
  })(); },[sessionId]);

  const stats = useMemo(()=>{
    const total = rows.length;
    const open = rows.filter(r=>!r.resolved).length;
    const diffAbs = rows.reduce((a,r)=> a + Math.abs(Number(r.diff||0)), 0);
    return { total, open, diffAbs };
  },[rows]);

  async function createSeal(){
    const call = httpsCallable(fn,"ccCreateSealToken");
    const r:any = await call({ sessionId });
    setSeal({ code: r.data.code, exp: r.data.exp });
    const ip = localStorage.getItem("printer_ip") || prompt("Yazıcı IP");
    if (ip) await fetch("/api/cc/print-seal", { method:"POST", body: JSON.stringify({ sessionId, code: r.data.code, printerIp: ip }) });
  }

  async function verifySeal(input:string){
    const call = httpsCallable(fn,"ccVerifySealToken");
    const r:any = await call({ code: input.trim() });
    alert("Mühür doğrulandı ✓");
    setSeal(null);
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-base font-semibold">CC Kapanış Özeti</div>
      <div className="rounded-xl p-3 bg-white/5 space-y-1">
        <div>Oturum: <b>{sessionId}</b></div>
        <div>Fark satırı: <b>{stats.total}</b> • Açık: <b className={stats.open?"text-amber-400":""}>{stats.open}</b></div>
        <div>Toplam mutlak fark: <b>{stats.diffAbs}</b></div>
        <div>Durum: <b>{sess?.status||"—"}{sess?.sealed? " • Mühürlü":""}</b></div>
      </div>

      <div className="flex gap-2">
        <button onClick={createSeal} className="px-3 py-2 rounded bg-white/10">QR Mühür Etiketi Yazdır</button>
        <button onClick={()=>document.getElementById("scan")?.focus()} className="px-3 py-2 rounded bg-emerald-600">QR/Kod Tara</button>
      </div>

      {seal && (
        <div className="rounded-xl p-3 bg-white/5">
          <div>Kod: <b>{seal.code}</b> • Geçerlilik: {(new Date(seal.exp!)).toLocaleTimeString()}</div>
        </div>
      )}

      <input id="scan" value={scan} onChange={e=>{
        const v=e.target.value;
        // el terminali QR okuyucu satır sonu bırakır → yakala
        if (/\n$/.test(v)){ verifySeal(v.replace(/\s+/g,"")); (e.target as any).value=""; setScan(""); }
        else setScan(v);
      }} placeholder="QR okut ya da 6 haneli kodu gir" className="w-full px-3 py-2 rounded bg-white/10" />
    </div>
  );
}
