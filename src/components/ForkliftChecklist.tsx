
"use client";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { dayKeyIstanbul } from "@/lib/dayKey";

type Item = { id:string; label:string };
export default function ForkliftChecklist({ forkId, onDone }:{ forkId:string; onDone:()=>void }){
  const [items,setItems]=useState<Item[]>([]);
  const [checks,setChecks]=useState<Record<string,boolean>>({});
  const [notes,setNotes]=useState("");

  useEffect(()=>{
    const unsub = onSnapshot(doc(db,"checklist_templates","forklift_daily"), s=>{
      const r:any=s.data(); setItems(r?.items||[]);
      setChecks((prev)=> {
        const base:Record<string,boolean>={};
        (r?.items||[]).forEach((it:Item)=> base[it.id] = prev[it.id] ?? false);
        return base;
      });
    });
    return ()=>unsub();
  },[]);

  const all = useMemo(()=> items.length>0 && items.every(i=> checks[i.id]), [items,checks]);

  function toggleAll(v:boolean){
    const next:Record<string,boolean>={}; items.forEach(i=> next[i.id]=v); setChecks(next);
  }

  async function save(){
    const day = dayKeyIstanbul();
    const id  = `${forkId}__${day}`;
    const allOk = items.every(i=> checks[i.id]);
    await setDoc(doc(db,"checklist_logs", id), {
      forkId, day, tz:"Europe/Istanbul",
      completedAt: new Date(),
      items: checks, allOk, notes
    }, { merge:true });
    onDone();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center">
      <div className="bg-background text-foreground rounded-2xl p-5 w-[min(560px,95vw)] space-y-3 shadow-2xl border border-border">
        <div className="text-lg font-semibold">Günlük Güvenlik Kontrolü</div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={e=>toggleAll(e.target.checked)}/>
          Tümünü seç
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          {items.map(it=>(
            <label key={it.id} className="flex items-center gap-2 border border-border rounded-lg px-3 py-2">
              <input type="checkbox" checked={!!checks[it.id]} onChange={e=> setChecks({...checks, [it.id]:e.target.checked})}/>
              {it.label}
            </label>
          ))}
        </div>
        <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Arıza veya not (opsiyonel)"
          className="w-full border border-input bg-transparent rounded-lg px-3 py-2 text-sm" rows={3}/>
        <div className="flex justify-end gap-2">
          <button onClick={save} disabled={!all} className="px-4 py-2 rounded-md text-white bg-emerald-600 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed">
            Kaydet ve Başla
          </button>
        </div>
        <p className="text-xs text-muted-foreground">* Güvenlik sebebiyle tüm maddeler işaretlenmeden işe başlanamaz.</p>
      </div>
    </div>
  );