
"use client";
import { collection, doc, getDocs, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { useAppStore } from "@/hooks/useAppStore";
import ForkliftChecklist from "@/components/ForkliftChecklist";
import Trainer from "@/components/training/Trainer";


type T = { id:string; title:string; prio?:number; zone?:string; status:string; etaMs?:number };
export default function MobileTasks(){
  const [rows,setRows]=useState<T[]>([]);
  const me=useAppStore(s=>s.session.uid);
  const [needsChecklist, setNeedsChecklist] = useState(false);
  const [needsTraining, setNeedsTraining] = useState(false);
  const forkId = "FORK001"; // This should be dynamic based on the user/device

  useEffect(()=> { 
    if(!me) return;
    (async()=>{
    const s=await getDocs(query(collection(db,"tasks"), where("assignee","==", me), where("status","in",["open","in_progress"])));
    const r = s.docs.map(d=>({ id:d.id, ...(d.data() as any) }));
    r.sort((a,b)=> (a.prio||99)-(b.prio||99)); // öncelik
    setRows(r);
  })(); },[me]);

  useEffect(()=> {
    if(!forkId) return;
    const unsub = onSnapshot(doc(db,"forklifts",forkId), s=> {
        const data = s.data() as any;
        setNeedsChecklist(Boolean(data?.needsChecklist));
        setNeedsTraining(Boolean(data?.needsTraining));
    });
    return ()=> unsub();
  },[forkId]);


  async function start(id:string){ /* status=in_progress + startedAt=now */ }
  async function done(id:string){ /* status=done */ }

  function fmt(ms?:number){ if(!ms) return "-"; const m=Math.round(ms/60000); return `${m}dk`; }
  
  return (
    <div className="p-4 space-y-3 text-sm">
       {needsChecklist && (
        <ForkliftChecklist 
          forkId={forkId} 
          onDone={async ()=>{
            await updateDoc(doc(db,"forklifts",forkId), { needsChecklist:false });
            setNeedsChecklist(false);
          }}
        />
      )}
      {needsTraining && <Trainer scenarioId="rcv_basic" />}
      <div className="text-lg font-semibold">Görevlerim</div>
      {rows.map(t=>(
        <div key={t.id} className="rounded-xl border border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-medium">{t.title}</div>
            <div className="text-xs opacity-70">{t.zone||"—"}</div>
          </div>
          <div className="text-xs opacity-70">Öncelik: {t.prio||"-"} • ETA: {fmt(t.etaMs)}</div>
          <div className="mt-2 flex gap-2">
            <button className="px-2 py-1 rounded bg-emerald-700" onClick={()=>start(t.id)}>Şimdi</button>
            <button className="px-2 py-1 rounded bg-white/10" onClick={()=>done(t.id)}>Tamam</button>
          </div>
        </div>
      ))}
       {!rows.length && <div className="text-center text-white/60 py-8">Size atanmış aktif görev yok.</div>}
       </div>
  );
}

      