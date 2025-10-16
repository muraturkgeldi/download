"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { diffInline } from "@/lib/ui/diff";

export default function Diff(){
  const [lhs,setLhs]=useState("label_templates:t1@v3");
  const [rhs,setRhs]=useState("label_templates:t1@v4");
  const [res,setRes]=useState<{oldHtml:string;newHtml:string}|null>(null);

  async function load(ref:string){
    // ref: "collection:id@v?"  (v? varsa versions koleksiyonundan)
    const [coll, rest] = ref.split(":"); const [id, ver] = rest.split("@v");
    if (ver){
      // versions'tan getir
      const r = await fetch(`/api/version/get?kind=${coll==="label_templates"?"template":"asset"}&id=${id}&v=${ver}`).then(r=>r.json());
      return coll==="label_templates" ? r.data?.body||"" : JSON.stringify(r.data||{},null,2);
    }else{
      const s = await getDoc(doc(db, coll, id)); const d:any=s.data();
      return coll==="label_templates" ? d?.body||"" : JSON.stringify(d||{},null,2);
    }
  }
  async function run(){
    setRes(null);
    try {
        const a = await load(lhs);
        const b = await load(rhs);
        setRes(diffInline(a,b));
    } catch(e) {
        console.error(e);
        alert("Veri yüklenemedi. Referansları kontrol edin.");
    }
  }

  useEffect(() => {
    run();
  }, []);

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-2">
        <input value={lhs} onChange={e=>setLhs(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
        <input value={rhs} onChange={e=>setRhs(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
      </div>
      <button onClick={run} className="px-3 py-1 rounded bg-white/10">Karşılaştır</button>
      {res && (
        <div className="grid grid-cols-2 gap-3">
          <pre className="rounded-xl border border-white/10 p-3 overflow-auto whitespace-pre-wrap" dangerouslySetInnerHTML={{__html:res.oldHtml}}/>
          <pre className="rounded-xl border border-white/10 p-3 overflow-auto whitespace-pre-wrap" dangerouslySetInnerHTML={{__html:res.newHtml}}/>
        </div>
      )}
    </div>
  );
}
