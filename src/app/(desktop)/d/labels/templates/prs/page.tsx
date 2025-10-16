"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, doc, getDoc, updateDoc } from "firebase/firestore";

function replaceAssetName(body:string, from:string, to:string){
  return body.replaceAll(new RegExp(`\\^XG${from}(\\b|,)`,"g"), `^XG${to}$1`);
}

export default function TemplatePRs(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{
    const s = await getDocs(collection(db,"template_prs"));
    setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  })();},[]);

  async function applyPR(pr:any){
    const t = await getDoc(doc(db,"label_templates", pr.templateId));
    if (!t.exists()) return;
    const cur:any = t.data();
    const body = replaceAssetName(cur.body||"", pr.from, pr.to);
    await updateDoc(doc(db,"label_templates", pr.templateId), { body, version:(cur.version||0)+1, updatedAt: Date.now() });
    await updateDoc(doc(db,"template_prs", pr.id), { status:"applied", appliedAt: Date.now() });
    alert(`Uygulandı: ${cur.name}`);
    // Refresh list
    const s = await getDocs(collection(db,"template_prs"));
    setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Şablon Değişiklik Önerileri</div>
      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th className="px-2 py-1 text-left">Şablon</th><th>Değişiklik</th><th>Durum</th><th></th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id} className="border-t border-white/10">
                <td className="px-2 py-1">{r.templateId}</td>
                <td className="px-2 py-1 font-mono">{r.from} → {r.to}</td>
                <td className="text-center">{r.status}</td>
                <td className="text-right px-2 py-1">
                  {r.status==="open" && <button onClick={()=>applyPR(r)} className="px-2 py-1 rounded bg-emerald-700">Uygula</button>}
                </td>
              </tr>
            ))}
             {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-white/60">Öneri yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
