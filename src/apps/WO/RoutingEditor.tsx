"use client";
import { doc, getDoc, setDoc, arrayUnion, updateDoc } from "firebase/firestore";
import { db, storage } from "@/lib/firebase/config";
import { useEffect, useRef, useState } from "react";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

type Step = { op:number; name:string; outSku:string };
type WOChecklist = { text: string; done: boolean };

export default function RoutingEditor(){
  const [sku,setSku]=useState("");
  const [steps,setSteps]=useState<Step[]>([]);
  const [checklist, setChecklist] = useState<WOChecklist[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState("");
  const [dirty,setDirty]=useState(false);
  const [loading,setLoading]=useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load(targetSku?:string){
    const key = (targetSku ?? sku).trim().toUpperCase();
    if (!key) return;
    setLoading(true);
    const s = await getDoc(doc(db,"routings", key));
    if (s.exists()){
      const data = s.data() as any;
      setSteps((data.steps||[]).map((x:any)=>({ op:Number(x.op||0), name:String(x.name||""), outSku:String(x.outSku||key) })));
      setChecklist(data.checklist || []);
      setPhotos(data.photos || []);
    } else {
      setSteps([]);
      setChecklist([]);
      setPhotos([]);
    }
    if (!targetSku) setDirty(false);
    setLoading(false);
  }

  function addStep(){
    const maxOp = steps.reduce((m,s)=>Math.max(m,s.op),0);
    setSteps([...steps, { op:maxOp?maxOp+10:10, name:"", outSku: sku.trim().toUpperCase() }]);
    setDirty(true);
  }

  function upd(i:number, k:keyof Step, v:string){
    const cp = steps.slice();
    (cp[i] as any)[k] = k==="op" ? Number(v||0) : v;
    setSteps(cp); setDirty(true);
  }

  function del(i:number){ const cp=[...steps]; cp.splice(i,1); setSteps(cp); setDirty(true); }
  function move(i:number, dir:-1|1){ const j=i+dir; if (j<0||j>=steps.length) return; const cp=[...steps]; [cp[i],cp[j]]=[cp[j],cp[i]]; setSteps(cp); setDirty(true); }

  async function save(){
    const key = sku.trim().toUpperCase(); if (!key) return alert("SKU gir");
    const clean = steps.map(s=>({ op:Number(s.op||0), name:s.name.trim(), outSku:(s.outSku||key).trim().toUpperCase() }))
                       .sort((a,b)=>a.op-b.op);
    await setDoc(doc(db,"routings", key), { sku:key, steps: clean, checklist, photos }, { merge:true });
    setDirty(false); alert("Kaydedildi");
  }

  async function addPhoto(e: any) {
    const file = e.target.files?.[0];
    if (!file || !sku) return;
    const storageRef = ref(storage, `wo_photos/${sku}/${file.name}`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    await updateDoc(doc(db,"work_orders",sku), { photos: arrayUnion(url) });
    setPhotos(p => [...p, url]);
  }

  function addChecklistItem() {
    if (!newChecklistItem.trim()) return;
    setChecklist(c => [...c, { text: newChecklistItem.trim(), done: false }]);
    setNewChecklistItem("");
    setDirty(true);
  }

  // Kopya: başka SKU’dan yükle ve mevcut SKU’ya uygula
  async function copyFrom(fromSku:string){
    if (!fromSku) return;
    const key = fromSku.trim().toUpperCase();
    const s = await getDoc(doc(db,"routings", key));
    if (!s.exists()) return alert("Kaynak routing yok");
    const data = s.data() as any;
    const mapped = (data.steps||[]).map((x:any)=>({ op:Number(x.op||0), name:String(x.name||""), outSku:String(x.outSku||sku.trim().toUpperCase()) }));
    setSteps(mapped); 
    setChecklist(data.checklist || []);
    setDirty(true);
  }

  // İçe aktar: JSON veya CSV
  function importFile(e: React.ChangeEvent<HTMLInputElement>){
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const text = String(reader.result||"").trim();
        let rows:Step[] = [];
        if (f.name.toLowerCase().endsWith(".json")){
          const obj = JSON.parse(text);
          rows = (obj.steps ?? obj) as Step[];
        } else {
          // CSV: op,name,outSku
          rows = text.split(/\r?\n/).filter(Boolean).map(line=>{
            const [op,name,outSku] = line.split(",").map(s=>s.trim());
            return { op:Number(op||0), name:name||"", outSku:(outSku||sku).toUpperCase() };
          });
        }
        setSteps(rows.map(r=>({ op:Number(r.op||0), name:String(r.name||""), outSku:String(r.outSku||sku).toUpperCase() }))
                    .sort((a,b)=>a.op-b.op));
        setDirty(true);
      }catch(err:any){ alert("İçe aktarım hatası: "+(err?.message||err)); }
    };
    reader.readAsText(f);
    e.target.value = "";
  }

  // Dışa aktar JSON
  function exportJson(){
    const blob = new Blob([JSON.stringify({ sku: sku.trim().toUpperCase(), steps, checklist }, null, 2)], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `routing_${(sku||"SKU").toUpperCase()}.json`;
    a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <div className="p-3 text-sm space-y-3">
      <div className="text-lg font-semibold">WO Routing Editor</div>

      <div className="flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[220px]">
          <label className="text-xs text-white/70">Ürün SKU</label>
          <input value={sku} onChange={e=>setSku(e.target.value)} onKeyDown={(e)=>{ if(e.key==="Enter") load(); }}
                 placeholder="FG-1001" className="w-full px-3 py-2 rounded bg-white/10"/>
        </div>
        <button onClick={()=>load()} className="px-3 py-2 rounded bg-white/10">{loading? "Yükleniyor…":"Yükle"}</button>
        <button onClick={addStep} className="px-3 py-2 rounded bg-amber-700">Adım Ekle</button>
        <button onClick={save} disabled={!dirty} className="px-3 py-2 rounded bg-emerald-600 disabled:bg-emerald-900/60">Kaydet</button>
        <div className="flex items-center gap-2">
          <input ref={fileRef} onChange={importFile} type="file" accept=".json,.csv" hidden />
          <button onClick={()=>fileRef.current?.click()} className="px-3 py-2 rounded bg-white/10">İçe Aktar (JSON/CSV)</button>
          <button onClick={exportJson} className="px-3 py-2 rounded bg-white/10">Dışa Aktar (JSON)</button>
        </div>
      </div>

      {/* Copy from */}
      <CopyBar onCopy={copyFrom} />

      <div className="grid grid-cols-2 gap-4">
        <div>
            <div className="rounded-2xl border border-white/10 overflow-hidden">
                <table className="w-full text-xs">
                <thead className="bg-white/5">
                    <tr>
                    <th className="px-2 py-1 text-left w-20">OP</th>
                    <th className="text-left">Adım Adı</th>
                    <th className="text-left w-60">Çıkış SKU (outSku)</th>
                    <th className="w-36"></th>
                    </tr>
                </thead>
                <tbody>
                    {steps.map((s,i)=>(
                    <tr key={i} className="border-t border-white/10">
                        <td className="px-2 py-1">
                        <input value={s.op} onChange={e=>upd(i,"op", e.target.value)}
                                className="w-20 px-2 py-1 rounded bg-white/10" inputMode="numeric"/>
                        </td>
                        <td className="px-2 py-1">
                        <input value={s.name} onChange={e=>upd(i,"name", e.target.value)}
                                className="w-full px-2 py-1 rounded bg-white/10"/>
                        </td>
                        <td className="px-2 py-1">
                        <input value={s.outSku} onChange={e=>upd(i,"outSku", e.target.value)}
                                className="w-full px-2 py-1 rounded bg-white/10"/>
                        </td>
                        <td className="px-2 py-1 text-right">
                        <button onClick={()=>move(i,-1)} className="px-2 py-1 rounded bg-white/10 mr-1">↑</button>
                        <button onClick={()=>move(i,+1)} className="px-2 py-1 rounded bg-white/10 mr-1">↓</button>
                        <button onClick={()=>del(i)} className="px-2 py-1 rounded bg-rose-700">Sil</button>
                        </td>
                    </tr>
                    ))}
                    {!steps.length && (
                    <tr><td colSpan={4} className="px-3 py-6 text-center text-white/60">Adım yok — “Adım Ekle / İçe Aktar / Kopyala” ile başlayın</td></tr>
                    )}
                </tbody>
                </table>
            </div>
        </div>
        <div className="space-y-3">
             <div className="font-medium">Kontrol Listesi</div>
             {checklist.map((item, index) => (
                <div key={index} className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={item.done} readOnly />
                    <span>{item.text}</span>
                </div>
             ))}
             <div className="flex gap-2">
                <input value={newChecklistItem} onChange={e => setNewChecklistItem(e.target.value)} placeholder="Yeni kontrol maddesi" className="flex-1 px-2 py-1 rounded bg-white/10 text-xs"/>
                <button onClick={addChecklistItem} className="px-2 py-1 rounded bg-white/10 text-xs">Ekle</button>
             </div>
             <div className="font-medium mt-4">Fotoğraflar</div>
             <div className="flex gap-2 flex-wrap">
                {photos.map(url => <img key={url} src={url} alt="WO Photo" className="w-24 h-24 object-cover rounded"/>)}
             </div>
             <input type="file" accept="image/*" onChange={addPhoto} className="text-xs"/>
        </div>
      </div>
    </div>
  );
}

function CopyBar({ onCopy }:{ onCopy:(fromSku:string)=>void }){
  const [from,setFrom]=useState("");
  return (
    <div className="flex items-end gap-2">
      <div className="flex-1 min-w-[220px]">
        <label className="text-xs text-white/70">Başka SKU’dan kopyala</label>
        <input value={from} onChange={e=>setFrom(e.target.value)} placeholder="FG-OLD-01"
               className="w-full px-3 py-2 rounded bg-white/10"/>
      </div>
      <button onClick={()=>onCopy(from)} className="px-3 py-2 rounded bg-white/10">Kopyala</button>
    </div>
  );
}
