
"use client";
import { useEffect, useState } from "react";
import { scenarios } from "@/training/scenarios";
import { saveProgress, awardBadge } from "@/lib/training/progress";
import { bus } from "@/lib/bus";
import { stepOk, trainDone } from "@/lib/gamify";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

function DoneBanner({ scenarioId }:{scenarioId:string}){
  const sc = scenarios.find(s=> s.id===scenarioId)!;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div className="backdrop-blur bg-emerald-700/80 text-white rounded-2xl px-4 py-3 shadow-xl">
        <div className="text-sm font-semibold">Eğitim tamamlandı ✅</div>
        <div className="text-xs opacity-80">{sc.badge ? `Rozet kazanıldı: ${sc.badge}`: "Puanınız kaydediliyor..."}</div>
      </div>
    </div>
  );
}

export default function Trainer({ scenarioId }:{ scenarioId:string }){
  const sc = scenarios.find(s=> s.id===scenarioId)!;
  const key = `train.${scenarioId}.idx`;
  const [i,setI]=useState<number>(()=> {
      if (typeof window === "undefined") return 0;
      return Number(localStorage.getItem(key)||0)
    });
  const step = sc?.steps[i];
  const [showTip, setShowTip] = useState(false);
  const [needsTraining, setNeedsTraining] = useState(false);
  const forkId = typeof window !== "undefined" ? (localStorage.getItem("forkId") || "FORK001") : "FORK001";

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "forklifts", forkId), s => {
      const d: any = s.data();
      setNeedsTraining(Boolean(d?.needsTraining));
    });
    return () => unsub();
  }, [forkId]);

  useEffect(()=>{
    if (typeof window !== "undefined") {
      localStorage.setItem(key,String(i));
    }
    const tgt = step?.target && document.querySelector(step.target) as HTMLElement|null;
    
    document.querySelectorAll('.training-ring').forEach(el => el.classList.remove('training-ring', 'ring-2', 'ring-emerald-500', 'rounded-md'));

    if (tgt) {
      tgt.scrollIntoView({ behavior:"smooth", block:"center" });
      tgt.classList.add("training-ring", "ring-2", "ring-emerald-500", "rounded-md");
    }

    if(!step) { trainDone(); return; }
    if (i>0) stepOk();
  },[i,step, sc, key]);

  useEffect(()=>{
    if(!step) return;
    saveProgress(sc.id, i, false);
    if (i >= sc.steps.length){ 
      saveProgress(sc.id, i, true); 
      if (sc.badge) awardBadge(sc.badge); 
    }
  }, [i, sc, step]);

  useEffect(()=>{
    if(!step) return;
    const off = bus.on("*", ()=>{}); // placeholder
    const map:Record<string,string> = {
      scan: "scan:sku",
      click: "ui:clicked",
      fill: "form:filled",
    };
    const ev = step.action ? map[step.action] : undefined;
    if(!ev) return;
    const unsub = bus.on(ev, (_e)=> setI(i+1));
    return ()=> unsub();
  },[i, step]);

  useEffect(()=>{
    if(!step) return;
    setShowTip(false);
    const t = setTimeout(()=> setShowTip(true), 12000); // 12 sn bekledik
    return ()=> clearTimeout(t);
  },[i, step]);

  if (!sc || !step) {
     return needsTraining ? (
       <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center">
         {/* This empty div is intentional to show the overlay */}
       </div>
     ) : <DoneBanner scenarioId={scenarioId}/>;
  }

  return (
    <>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
        <div className="backdrop-blur bg-black/50 text-white rounded-2xl px-4 py-3 shadow-xl max-w-[90vw]">
          <div className="text-sm font-semibold">{sc.name} — {i+1}/{sc.steps.length}</div>
          <div className="text-xs opacity-80">{step.title}{step.hint?` • ${step.hint}`:""}</div>
          {showTip && step.hint && (
            <div className="mt-2">
              <video width="260" controls playsInline src={`/help_tips/${step.id}.mp4`} className="rounded-xl border border-white/10"/>
            </div>
          )}
          <div className="mt-2 flex gap-2 justify-end">
            <button onClick={()=> setI(Math.max(0,i-1))} className="px-3 py-1 rounded bg-white/10">Geri</button>
            <button onClick={()=> setI(Math.min(sc.steps.length, i+1))} className="px-3 py-1 rounded bg-emerald-600">İleri</button>
          </div>
        </div>
      </div>
      {needsTraining && (
        <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center">
          <div className="bg-white text-black rounded-2xl p-6 max-w-md space-y-3">
            <div className="text-lg font-semibold">Hız Güvenliği Eğitimi</div>
            <ol className="list-decimal pl-5 text-sm space-y-2">
              <li>Hız limitlerine uyun (bölge tabelalarını takip edin).</li>
              <li>Kesişen yollarda yavaşlayın, korna kullanın.</li>
              <li>Yaya trafiğine öncelik verin.</li>
            </ol>
            <button
              className="px-4 py-2 rounded bg-emerald-600 text-white"
              onClick={async ()=>{
                await updateDoc(doc(db,"forklifts",forkId), { needsTraining:false });
                await updateDoc(doc(db,"training_flags",forkId), { required:false } as any).catch(()=>{});
              }}
            >Eğitimi Tamamladım</button>
          </div>
        </div>
      )}
    </>
  );
}
