"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, addDoc, serverTimestamp, query, where, orderBy, updateDoc, doc } from "firebase/firestore";
import LabelPreview from "@/components/LabelPreview";
import { renderTemplate } from "@/lib/labels/render";
import { extractVars } from "@/lib/labels/validateVars";
import { diffLines } from "@/lib/diff";


export default function LabelTemplates(){
  const [items,setItems]=useState<any[]>([]);
  const [body,setBody]=useState("^XA^LH20,20^FO20,20^FD{{consignee}}^FS{{#phone}}^FO20,60^FDTEL: {{phone}}^FS{{/phone}}^FO20,100^BQN,2,6^FDQA,{{consignee}} {{pieceIndex}}/{{totalPieces}}^FS^XZ");
  const [lang,setLang]=useState<"PPLB"|"PPLA"|"TSPL">("PPLB");
  const [name,setName]=useState("courier_big");
  const [info,setInfo]=useState("");
  
  const [varsJson,setVarsJson] = useState<string>(JSON.stringify({
    consignee:"AHMET CANDAN",
    pieceIndex:1, totalPieces:2,
    phone:"5551234567", note:"GÜVENLİĞE BIRAK"
  }, null, 2));
  const [useJsonForPreview,setUseJsonForPreview] = useState<boolean>(true);

  const [lhs,setLhs]=useState<string>(""); // seçili eski
  const [rhs,setRhs]=useState<string>(""); // seçili yeni (body)
  const [diff,setDiff]=useState<any[]>([]);

  async function load(){
    const s = await getDocs(query(collection(db,"label_templates"), where("name","==", name), orderBy("version","desc")));
    setItems(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }
  useEffect(()=>{ load(); },[name]);

  async function saveNew(){
    const ver = (items[0]?.version||0)+1;
    let parsed:any={}; try{ parsed=JSON.parse(varsJson||"{}"); }catch{}
    const dynamicVars = Object.keys(parsed);
    const inferredVars = extractVars(body);
    const mergedVars = Array.from(new Set([ ...dynamicVars, ...inferredVars ]));
    
    await addDoc(collection(db,"label_templates"), {
      name, version:ver, lang, body, 
      vars: mergedVars,
      required: ["consignee","pieceIndex","totalPieces"],
      exampleVars: parsed,
      isDefault:false, 
      createdAt: serverTimestamp(), createdBy: "ui"
    });
    setInfo(`Kaydedildi v${ver}`); await load();
  }
  async function setDefault(id:string){
    await Promise.all(items.map(it=> updateDoc(doc(db,"label_templates", it.id), { isDefault: it.id===id })));
    setInfo("Default güncellendi"); await load();
  }
  
  const previewData = (()=> {
    try { return useJsonForPreview ? JSON.parse(varsJson) : {
      consignee:"AHMET CANDAN", pieceIndex:1, totalPieces:2, phone:"", note:""
    }; } catch { return { consignee:"AHMET CANDAN", pieceIndex:1, totalPieces:2 }; }
  })();
  const previewRaw = renderTemplate(body, previewData);


  return (
    <div className="p-4 grid md:grid-cols-2 gap-4 text-sm">
      <div className="space-y-2">
        <div className="text-lg font-semibold">Etiket Şablonları</div>
        <div className="flex gap-2">
          <input value={name} onChange={e=>setName(e.target.value)} className="px-2 py-1 rounded bg-white/10" />
          <select value={lang} onChange={e=>setLang(e.target.value as any)} className="px-2 py-1 rounded bg-white/10">
            <option value="PPLB">PPLB</option><option value="PPLA">PPLA</option><option value="TSPL">TSPL</option>
          </select>
          <button onClick={saveNew} className="px-3 py-1 rounded bg-emerald-600">Yeni Versiyon Kaydet</button>
        </div>
        <textarea value={body} onChange={e=>setBody(e.target.value)}
          className="w-full h-[260px] bg-white/5 border border-white/10 rounded-xl p-3 font-mono text-xs"/>
        {info && <div className="text-xs opacity-70">{info}</div>}

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="font-semibold">Örnek Değişkenler (JSON)</div>
            <label className="text-xs opacity-70 inline-flex items-center gap-1">
              <input type="checkbox" checked={useJsonForPreview} onChange={e=>setUseJsonForPreview(e.target.checked)} />
              Önizlemede bu JSON'u kullan
            </label>
            <button
              onClick={()=>{
                const a=document.createElement("a");
                a.href="data:application/json;charset=utf-8,"+encodeURIComponent(varsJson);
                a.download=`${name}_vars.json`; a.click();
              }}
              className="px-2 py-1 rounded bg-white/10 text-xs border border-white/10">JSON Dışa Aktar</button>
            <input type="file" accept="application/json" className="text-xs"
              onChange={e=>{
                const f=e.target.files?.[0]; if(!f) return;
                const r=new FileReader();
                r.onload=()=> setVarsJson(String(r.result||"{}"));
                r.readAsText(f);
              }}/>
          </div>
          <textarea value={varsJson} onChange={e=>setVarsJson(e.target.value)}
            className="w-full h-[160px] bg-white/5 border border-white/10 rounded-xl p-3 font-mono text-xs"/>
        </div>

        <div className="mt-3">
          <div className="font-medium mb-1">Versiyonlar</div>
            <div className="flex items-center gap-2 mb-2">
                <button className="px-2 py-1 rounded bg-emerald-700 text-xs"
                onClick={()=> setDiff(diffLines(lhs||"", rhs||body))}>Diff Hesapla</button>
            </div>
          <div className="space-y-2">
            {items.map(it=>(
              <div key={it.id} className="p-2 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2">
                  <div className="font-mono text-xs">v{it.version}</div>
                  {it.isDefault ? <span className="px-2 py-0.5 text-[10px] rounded-full bg-emerald-700">default</span>
                                : <button onClick={()=>setDefault(it.id)} className="px-2 py-0.5 text-[10px] rounded bg-white/10">Default yap</button>}
                   <button className="ml-auto px-2 py-0.5 text-[10px] rounded bg-white/10"
                    onClick={()=>{ setLhs(it.body); setDiff([]); }}>Solda</button>
                  <button className="px-2 py-0.5 text-[10px] rounded bg-white/10"
                    onClick={()=>{ setRhs(it.body); setDiff([]); }}>Sağda</button>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs opacity-80">Gövdeyi göster</summary>
                  <pre className="text-[10px] whitespace-pre-wrap">{it.body}</pre>
                </details>
              </div>
            ))}
          </div>

           {diff.length>0 && (
            <div className="mt-3 rounded-xl border border-white/10 overflow-hidden">
                <div className="grid grid-cols-2 text-[11px] bg-white/5 px-2 py-1">
                <div>Eski</div><div>Yeni</div>
                </div>
                <div className="max-h-[300px] overflow-auto">
                {diff.map((d,i)=>(
                    <div key={i} className={`grid grid-cols-2 gap-2 px-2 py-1 ${d.type==="same"?"":"bg-black/20"}`}>
                    <pre className={`whitespace-pre-wrap ${d.type==="del"?"text-rose-400":""}`}>{d.a ?? ""}</pre>
                    <pre className={`whitespace-pre-wrap ${d.type==="add"?"text-emerald-400":""}`}>{d.b ?? ""}</pre>
                    </div>
                ))}
                </div>
            </div>
            )}

        </div>
      </div>

      <div className="space-y-2">
        <div className="font-semibold">Önizleme (Canlı)</div>
        <LabelPreview raw={previewRaw} w={600} h={300}/>
      </div>
    </div>
  );
}
