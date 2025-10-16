"use client";
import { useEffect, useState } from "react";

export default function AssetUpload(){
  const [name,setName]=useState("logo_main");
  const [file,setFile]=useState<File|null>(null);
  const [w,setW]=useState<number|''>('');
  const [h,setH]=useState<number|''>('');
  const [dither,setDither]=useState(true);
  const [thr,setThr]=useState(170);
  const [res,setRes]=useState<any>(null);
  const [locked,setLocked]=useState<{name:string; cloned?:string}|null>(null);
  const [cleanKey,setCleanKey]=useState("medium");

  useEffect(()=>{ (async()=>{
    if (!name) return;
    const r = await fetch(`/api/labels/assets?name=${encodeURIComponent(name)}`);
    if (r.ok){ const j = await r.json(); if (j.ok && j.defaultCleanKey) setCleanKey(j.defaultCleanKey); }
  })() }, [name]);

  async function submit(){
    if (!file) return;
    const arr = await file.arrayBuffer();
    const base64 = `data:${file.type};base64,` + btoa(String.fromCharCode(...new Uint8Array(arr)));
    const r = await fetch("/api/labels/assets", {
      method:"POST",
      body: JSON.stringify({
        name,
        dataPng: base64,
        mime: file.type||"image/png",
        gf: { width: w||undefined, height: h||undefined, threshold: thr, dither },
        cleanKey
      })
    });
    if (r.status===423){ // locked
      setLocked({ name });
      return;
    }
    const j = await r.json(); setRes(j);
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Asset Yükle (^GF cache’li)</div>
       {locked && (
        <div className="p-3 rounded-xl bg-amber-900/30 border border-amber-700 text-sm space-y-2">
          <div className="font-semibold">Asset yayınlı şablonlarda kullanılıyor: <span className="font-mono">{locked.name}</span></div>
          <div>Klonlayıp yeni adıyla devam edelim mi?</div>
          <div className="flex gap-2">
            <button onClick={async ()=>{
              const rr = await fetch("/api/labels/assets", {
                method:"POST",
                body: JSON.stringify({ name: locked.name, cloneIfLocked:true })
              });
              const j = await rr.json();
              if (j.ok && j.cloned){ setLocked({ name: locked.name, cloned: j.cloned }); setName(j.cloned); }
            }} className="px-2 py-1 rounded bg-emerald-700">Klonla</button>
            <button onClick={()=> setLocked(null)} className="px-2 py-1 rounded bg-white/10">İptal</button>
          </div>
          {locked.cloned && <div className="text-emerald-300">Klon oluşturuldu: <b>{locked.cloned}</b>. Dosyanı tekrar yükle ve şablonlarında bu yeni adı kullan.</div>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="name (örn. logo_main)" className="px-3 py-2 rounded bg-white/10"/>
        <input type="file" accept="image/png,image/jpeg" onChange={e=>setFile(e.target.files?.[0]||null)} className="px-3 py-2 rounded bg-white/10"/>
        <input type="number" value={w} onChange={e=>setW(e.target.value?+e.target.value:'' )} placeholder="GF width(px) opsiyonel" className="px-3 py-2 rounded bg-white/10"/>
        <input type="number" value={h} onChange={e=>setH(e.target.value?+e.target.value:'' )} placeholder="GF height(px) opsiyonel" className="px-3 py-2 rounded bg-white/10"/>
        <label className="flex items-center gap-2"><input type="checkbox" checked={dither} onChange={e=>setDither(e.target.checked)}/> Dither</label>
        <input type="number" value={thr} onChange={e=>setThr(+e.target.value)} placeholder="threshold" className="px-3 py-2 rounded bg-white/10"/>
        <select value={cleanKey} onChange={e=>setCleanKey(e.target.value)} className="px-2 py-1 rounded bg-white/10">
          <option value="light">Light</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>
      <button onClick={submit} className="px-3 py-2 rounded bg-emerald-600">Yükle & GF Üret</button>
      {res && <pre className="text-xs bg-white/5 border border-white/10 rounded-xl p-3">{JSON.stringify(res,null,2)}</pre>}
      {Array.isArray(res?.affected) && res.affected.length>0 &&
        <div className="mt-2 text-xs bg-amber-900/30 border border-amber-700 rounded-xl p-2">
          <div className="font-semibold mb-1">Etkilenen şablonlar:</div>
          <ul className="list-disc list-inside">{res.affected.map((t:string)=><li key={t}>{t}</li>)}</ul>
        </div>
      }
    </div>
  );
}
