"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function CountConsole(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"count_sessions"), orderBy("createdAt","desc")),
    s=> setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);

  async function start(){
    const name = prompt("Oturum adı", `Cycle-${Date.now()}`) || undefined;
    const call = httpsCallable(getFunctions(app), "startCountSession");
    const res:any = await call({ name });
    window.location.assign(`/d/count/${res.data.sessionId}`);
  }

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">Sayım Oturumları</div>
        <button onClick={start} className="px-3 py-2 rounded bg-emerald-600">Yeni Oturum</button>
      </div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Ad</th><th>Durum</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.name||r.id}</td>
                <td className="text-center">{r.status}</td>
                <td className="px-2 py-1 text-right">
                  <Link className="px-2 py-1 rounded bg-white/10" href={`/d/count/${r.id}`}>Aç</Link>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={3} className="px-2 py-6 text-center text-white/60">Kayıt yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
