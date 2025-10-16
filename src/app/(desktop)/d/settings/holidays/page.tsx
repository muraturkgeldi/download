
"use client";
import { db } from "@/lib/firebase/config";
import { collection, deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";

export default function HolidaysPage(){
  const [rows,setRows]=useState<any[]>([]);
  const [date,setDate]=useState(""); const [name,setName]=useState("");

  async function load(){ const s=await getDocs(collection(db,"holidays")); setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})).sort((a,b)=>a.id.localeCompare(b.id))); }
  useEffect(()=>{ load(); },[]);

  async function add(){ if(!date) return; await setDoc(doc(db,"holidays",date),{ name:name||"Tatil" }); setDate(""); setName(""); load(); }
  async function del(id:string){ await deleteDoc(doc(db,"holidays",id)); load(); }

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Resmi Tatiller</div>
      <div className="flex gap-2">
        <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="px-3 py-2 rounded bg-white/10"/>
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Ad (opsiyonel)" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={add} className="px-3 py-2 rounded bg-emerald-600 text-white">Ekle</button>
      </div>
      <table className="w-full text-xs">
        <thead className="bg-white/5"><tr><th>Gün</th><th>Ad</th><th></th></tr></thead>
        <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10">
              <td className="px-2 py-1">{r.id}</td>
              <td className="px-2 py-1">{r.name||"-"}</td>
              <td className="px-2 py-1 text-right">
                <button onClick={()=>del(r.id)} className="text-rose-400">Sil</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

      