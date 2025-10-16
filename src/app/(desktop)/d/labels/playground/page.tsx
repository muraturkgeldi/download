"use client";
import { useEffect, useMemo, useState } from "react";
import LabelPreview from "@/components/LabelPreview";
import { renderTemplate } from "@/lib/labels/render";
import { extractVars, validateData } from "@/lib/labels/validateVars";
import { labelPx } from "@/lib/labels/units";

export default function LabelPlayground(){
  const [tpl,setTpl]=useState("^XA^LH20,20^FO20,30^FD{{UPPER:consignee}}^FS^FO20,80^BQN,2,6^FDQA,{{consignee}} {{pieceIndex}}/{{totalPieces}}^FS^XZ");
  const [json,setJson]=useState(JSON.stringify({consignee:"AHMET CANDAN",pieceIndex:1,totalPieces:2,phone:"",note:"",now:Date.now()},null,2));
  const data = useMemo(()=>{ try{ return JSON.parse(json); }catch{ return {}; } },[json]);

  const [dpi,setDpi]=useState<203|300|600>(203);
  const [wmm,setWmm]=useState(100);
  const [hmm,setHmm]=useState(70);
  const [pageW,setPageW] = useState(600);
  const [pageH,setPageH] = useState(300);
  const [rotate,setRotate] = useState(0);
  const [copies,setCopies]=useState(1);
  const [nup,setNup]=useState<{cols:number; rows:number; gap:number}|null>(null);

  useEffect(()=>{
    const { w,h } = labelPx({ wmm, hmm, dpi });
    setPageW(w); setPageH(h);
  },[wmm,hmm,dpi]);


  const vars = useMemo(()=>extractVars(tpl),[tpl]);
  const must = useMemo(()=>validateData(["consignee","pieceIndex","totalPieces"], data),[data]); // temel zorunlular
  const raw  = useMemo(()=>renderTemplate(tpl, data),[tpl,data]);

  async function printArgox(){
    const lang = (localStorage.getItem("argox_lang") as any) || "PPLB";
    await fetch("/api/print/queue",{ method:"POST", body: JSON.stringify({ lang, payload: raw, profile: { host:"10.0.0.41", port:9100, lang } }) });
    alert("Argox’a gönderildi ✓");
  }
  async function printHP(){
    const r = await fetch("/api/labels/render/pdf",{ method:"POST", body: JSON.stringify({ raw, pageW, pageH, rotate, copies, nup }) });
    const j = await r.json();
    await fetch("/api/print/queue",{ method:"POST", body: JSON.stringify({ lang:"PDF", payload: j.base64, profile: { url:"http://10.0.0.50:631/ipp/print" } }) });
    alert("HP’ye PDF gönderildi ✓");
  }
  async function downloadPDF(){
    const r = await fetch("/api/labels/render/pdf",{ method:"POST", body: JSON.stringify({ raw, pageW, pageH, rotate, copies, nup }) });
    const j = await r.json(); const a=document.createElement("a");
    a.href="data:application/pdf;base64,"+j.base64; a.download="etiket.pdf"; a.click();
  }

  async function printMany(){
    // Örnek: aynı şablondan 10 etiket (2x2 N-up ile 3 sayfada)
    const raws = Array.from({length:10}, ()=> raw);
    const r = await fetch("/api/labels/render/pdf", {
      method:"POST",
      body: JSON.stringify({ list: raws, pageW, pageH, rotate, nup:{cols:2,rows:2,gap:20} })
    });
    const j = await r.json();
    await fetch("/api/print/queue", { method:"POST", body: JSON.stringify({ lang:"PDF", payload: j.base64, profile: { url:"http://10.0.0.50:631/ipp/print" } }) });
    alert("HP’ye toplu PDF gönderildi ✓");
  }

  return (
    <div className="p-4 grid md:grid-cols-2 gap-4 text-sm">
      <div className="space-y-3">
        <div className="font-semibold">Şablon (ZPL/TSPL)</div>
        <textarea value={tpl} onChange={e=>setTpl(e.target.value)} className="w-full h-[220px] bg-white/5 border border-white/10 rounded-xl p-3 font-mono text-xs"/>
        <div className="font-semibold">Değişkenler (JSON)</div>
        <textarea value={json} onChange={e=>setJson(e.target.value)} className="w-full h-[160px] bg-white/5 border border-white/10 rounded-xl p-3 font-mono text-xs"/>
        
        <div className="flex flex-wrap gap-2 items-center">
            <label className="text-xs">DPI
                <select value={dpi} onChange={e=>setDpi(Number(e.target.value) as any)} className="ml-1 px-2 py-1 rounded bg-white/10">
                <option value={203}>203</option><option value={300}>300</option><option value={600}>600</option>
                </select>
            </label>
            <label className="text-xs">Genişlik (mm) <input type="number" value={wmm} onChange={e=>setWmm(+e.target.value)} className="w-20 px-2 py-1 rounded bg-white/10"/></label>
            <label className="text-xs">Yükseklik (mm) <input type="number" value={hmm} onChange={e=>setHmm(+e.target.value)} className="w-20 px-2 py-1 rounded bg-white/10"/></label>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <label className="text-xs">Genişlik(px) <input type="number" value={pageW} onChange={e=>setPageW(+e.target.value)} className="w-24 px-2 py-1 rounded bg-white/10"/></label>
          <label className="text-xs">Yükseklik(px) <input type="number" value={pageH} onChange={e=>setPageH(+e.target.value)} className="w-24 px-2 py-1 rounded bg-white/10"/></label>
          <label className="text-xs">Döndür (0/90/180/270) <input type="number" value={rotate} onChange={e=>setRotate(+e.target.value)} className="w-24 px-2 py-1 rounded bg-white/10"/></label>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
            <label className="text-xs">Kopya <input type="number" value={copies} onChange={e=>setCopies(Math.max(1,+e.target.value))} className="w-20 px-2 py-1 rounded bg-white/10"/></label>
            <label className="text-xs">N-up (cols×rows, px gap)
                <input placeholder="2x2" onChange={e=>{
                const v=e.target.value; const m=v.match(/(\d+)x(\d+)/i);
                if(m){ setNup({ cols:+m[1], rows:+m[2], gap: 20 }); } else setNup(null);
                }} className="ml-1 w-20 px-2 py-1 rounded bg-white/10"/>
            </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={printArgox}   className="px-3 py-2 rounded bg-white/10">Argox Yazdır</button>
          <button onClick={printHP}      className="px-3 py-2 rounded bg-white/10">HP (PDF) Yazdır</button>
          <button onClick={downloadPDF}  className="px-3 py-2 rounded bg-white/10">PDF İndir</button>
          <button onClick={printMany}    className="px-3 py-2 rounded bg-white/10">Toplu PDF Yazdır</button>
        </div>
        <div className="text-xs opacity-80">
          Vars: {vars.join(", ")||"—"} { !must.ok && <span className="text-amber-400 ml-2">Eksik: {must.missing.join(", ")}</span> }
        </div>
      </div>
      <div>
        <div className="font-semibold mb-2">Önizleme</div>
        <LabelPreview raw={raw} w={pageW} h={pageH}/>
      </div>
    </div>
  );
}
