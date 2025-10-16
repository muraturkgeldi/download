"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, orderBy, limit, query } from "firebase/firestore";

export default function WebhookHealth(){
  const [docs,setDocs]=useState<{id:string; dir:string; last:any}[]>([]);
  const [sel,setSel]=useState<string|null>(null);
  const [events,setEvents]=useState<any[]>([]);
  const [err,setErr]=useState<string>("");

  useEffect(()=>{ (async()=>{
    try{
      const s = await getDocs(collection(db,"webhook_attempts"));
      const arr = s.docs.map(d=>({ id:d.id, ...(d.data() as any) }))
        .sort((a,b)=> (b.last?.seconds||0) - (a.last?.seconds||0));
      setDocs(arr);
    }catch(e:any){ setErr(String(e?.message||e)); }
  })(); },[]);

  useEffect(()=>{ (async()=>{
    if(!sel){ setEvents([]); return; }
    const s = await getDocs(query(collection(db,"webhook_attempts", sel, "events"), orderBy("at","desc"), limit(10)));
    setEvents(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  })(); },[sel]);

  return (
    <div className="p-4 text-sm space-y-4">
      <div className="text-lg font-semibold">Webhook Sağlık</div>
      {err && <div className="text-amber-400">{err}</div>}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">Akışlar</div>
          <div className="space-y-2 max-h-[60vh] overflow-auto">
            {docs.map(d=>(
              <button key={d.id} onClick={()=>setSel(d.id)}
                className={`w-full text-left px-3 py-2 rounded-xl bg-white/5 border ${sel===d.id?"border-emerald-500/50":"border-white/10"}`}>
                <div className="text-xs opacity-70">{d.dir?.toUpperCase()||"?"}</div>
                <div className="font-mono text-xs">{d.id}</div>
                <div className="text-[10px] opacity-60">last: {d.last?.toDate?.()?.toISOString?.()||""}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 p-3">
          <div className="font-medium mb-2">Son 10 Event {sel?`— ${sel}`:""}</div>
          <div className="space-y-2 max-h-[60vh] overflow-auto">
            {events.map(e=>(
              <pre key={e.id} className="text-xs bg-black/30 p-2 rounded-xl overflow-auto">
{JSON.stringify({ at:e.at?.toDate?.()?.toISOString?.(), ...e.data }, null, 2)}
              </pre>
            ))}
            {!events.length && <div className="text-xs opacity-60">Seçim yapın.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
