"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, app } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useMemo, useState } from "react";

export default function CountSessionPage({ params }:{ params:{ id:string } }){
  const id = params.id;
  const [locks,setLocks]=useState<any[]>([]);
  const [lines,setLines]=useState<any[]>([]);

  useEffect(()=> onSnapshot(query(collection(db,"count_locks"), where("sessionId","==", id)),
    s=> setLocks(s.docs.map(d=>d.data())) ),[id]);

  useEffect(()=> onSnapshot(query(collection(db,"count_session_lines"), where("sessionId","==", id)),
    s=> setLines(s.docs.map(d=>d.data())) ),[id]);

  const summary = useMemo(()=>{
    const map = new Map<string, number>();
    for (const l of lines){
      const k = `${l.loc}`;
      map.set(k, (map.get(k)||0) + Number(l.counted||0));
    }
    return Array.from(map.entries()).map(([loc, qty])=>({ loc, qty }));
  },[lines]);

  async function finalize(){
    const call = httpsCallable(getFunctions(app), "finalizeCountSession");
    await call({ sessionId:id });
    alert("Oturum kapatıldı ve farklar ledger'a post edildi.");
  }

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="text-lg font-semibold">Oturum: {id}</div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Lokasyon</th><th>Toplam Counted</th></tr></thead>
          <tbody>
            {summary.map(r=>(
              <tr key={r.loc} className="border-t border-white/10">
                <td className="px-2 py-1">{r.loc}</td>
                <td className="text-center">{r.qty}</td>
              </tr>
            ))}
            {!summary.length && <tr><td colSpan={2} className="px-2 py-6 text-center text-white/60">Henüz satır yok</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex gap-2">
        <button onClick={finalize} className="px-3 py-2 rounded bg-emerald-600">Oturumu Kapat + Post Et</button>
      </div>

      <div className="text-xs text-white/60">Kilitler: {locks.map(l=>l.loc).join(", ")||"—"}</div>
    </div>
  );
}
