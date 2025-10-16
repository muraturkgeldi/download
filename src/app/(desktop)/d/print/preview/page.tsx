"use client";
import { useEffect, useMemo, useState } from "react";
import { scaleBarcode, mmToDots } from "@/lib/printing/scale";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export default function PrintPreview(){
  const [code,setCode]=useState("YZW0001");
  const [s,setS]=useState<any>({ dpi:203, maxWmm:60, label:{w:100,h:150} });

  useEffect(()=> onSnapshot(doc(db,"settings","global"), d=>{
    const x=d.data() as any; 
    if (x) {
      setS((p:any)=> ({ ...p, dpi:x?.print?.dpi||203, maxWmm:x?.print?.maxWmm||60 }));
    }
  }),[]);

  const calc = useMemo(()=> scaleBarcode({ dpi:s.dpi, maxWmm:s.maxWmm, dataLen:code.length }),[s,code]);

  const demo = `
^XA
^PW${mmToDots(s.label?.w||100, s.dpi)}
^BY${calc.moduleDots},2,100
^FO60,120^BCN,100,Y,N,N^FD${code}^FS
^XZ`.trim();

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Barkod Ölçek Tuning</div>
      <input value={code} onChange={e=>setCode(e.target.value)} className="px-3 py-2 bg-white/10 rounded"/>
      <div className="text-xs opacity-70">moduleDots: {calc.moduleDots} • maxWmm: {s.maxWmm} • dpi: {s.dpi}</div>
      <pre className="bg-white/5 p-3 rounded-xl whitespace-pre-wrap">{demo}</pre>
    </div>
  );
}
