
"use client";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { businessMsBetween, remainingBusinessMs } from "@/lib/sla/worktime";
import ForkliftChecklist from "@/components/ForkliftChecklist";
import { onSnapshot } from "firebase/firestore";

const cal = { workdays:[1,2,3,4,5], start:"08:30", end:"18:00" };
function fmt(ms:number){ const h=Math.floor(ms/3600000), m=Math.floor((ms%3600000)/60000); return `${h}sa ${m}dk`; }


export default function Tasks(){
  const [rows,setRows]=useState<any[]>([]);
  const [now, setNow] = useState(new Date());
  const [needsChecklist, setNeedsChecklist] = useState(false);
  const forkId = "FORK001"; // This should be dynamic based on the user/device

  useEffect(()=>{ (async()=>{ const s=await getDocs(collection(db,"tasks")); setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))); })(); },[]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(()=> {
    if(!forkId) return;
    const unsub = onSnapshot(doc(db,"forklifts",forkId), s=> setNeedsChecklist(Boolean((s.data() as any)?.needsChecklist)));
    return ()=> unsub();
  },[forkId]);


  async function toggleItem(t:any, itemId:string){
    const items = t.items.map((x:any)=> x.id===itemId ? { ...x, ok:!x.ok } : x);
    await updateDoc(doc(db,"tasks", t.id), { items, status: items.every((x:any)=>x.ok) ? "in_progress" : t.status });
    // Refresh local state to reflect change immediately
    setRows(rows.map(row => row.id === t.id ? {...row, items} : row));
  }
  
  async function approve(t:any, me:string){
    const approvals = [...(t.approvals||[]), { by:me, at:Date.now() }];
    const status = approvals.length >= (t.requiredApprovals||1) && (t.items||[]).every((x:any)=>x.ok) ? "done":"in_progress";
    await updateDoc(doc(db,"tasks", t.id), { approvals, status });
    // Refresh local state
    setRows(rows.map(row => row.id === t.id ? {...row, approvals, status} : row));
  }

  if (needsChecklist) {
    return <ForkliftChecklist forkId={forkId} onDone={() => setNeedsChecklist(false)} />;
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Görevler</div>
      {rows.map(t=>(
        <div key={t.id} className="rounded-xl border border-white/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-medium">{t.title}</div>
            <div className="flex items-center gap-2">
                {t.createdAt && t.slaMs && t.status !== 'done' && (
                    <div className={`text-xs px-2 py-0.5 rounded-full ${remainingBusinessMs(new Date(t.createdAt), t.slaMs, now, cal) === 0 ? "bg-rose-700" : remainingBusinessMs(new Date(t.createdAt), t.slaMs, now, cal) < 60*60000 ? "bg-amber-700" : "bg-emerald-700"}`}>
                        SLA: {fmt(remainingBusinessMs(new Date(t.createdAt), t.slaMs, now, cal))}
                    </div>
                )}
                <div className={`text-xs ${t.status==="done"?"text-emerald-300": t.status==="open"?"text-amber-300":"text-blue-300"}`}>{t.status}</div>
            </div>
          </div>
          <div className="space-y-1">
            {t.items?.map((it:any)=>(
              <label key={it.id} className="flex items-center gap-2">
                <input type="checkbox" checked={!!it.ok} onChange={()=>toggleItem(t,it.id)}/>
                <span>{it.text}</span>
              </label>
            ))}
          </div>
          <div className="text-xs opacity-70">Onay: {t.approvals?.length||0}/{t.requiredApprovals||1}</div>
          <div className="flex gap-2">
            <button onClick={()=>approve(t, "uid_current")} className="px-2 py-1 rounded bg-emerald-700 text-xs">Onay Ver</button>
            <button onClick={async()=> await updateDoc(doc(db,"tasks",t.id), { status:"hold" })} className="px-2 py-1 rounded bg-white/10 text-xs">Beklet</button>
          </div>
        </div>
      ))}
    </div>
  );
}
