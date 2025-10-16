"use client";
import { db } from "@/lib/firebase/config";
import { collection, deleteDoc, doc, getDocs, setDoc, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";

export default function HolidaysPage(){
  const [rows,setRows]=useState<any[]>([]);
  const [date,setDate]=useState("");
  const [name,setName]=useState("");
  const [year,setYear]=useState(new Date().getFullYear().toString());

  async function load(){
    const s=await getDocs(query(collection(db,`holidays/${year}`)));
    setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})).sort((a,b)=>a.id.localeCompare(b.id)));
  }
  useEffect(()=>{ load(); },[year]);

  async function add(){
    if(!date) return;
    const y = date.slice(0,4);
    await setDoc(doc(db,`holidays/${y}`,date),{ name:name||"Tatil" });
    setDate(""); setName("");
    if (y === year) load();
  }
  async function del(id:string){
    const y = id.slice(0,4);
    await deleteDoc(doc(db,`holidays/${y}`,id));
    load();
  }

  async function bulkImport(jsonText:string){
    try {
      const data = JSON.parse(jsonText);
      await fetch("/api/calendar/holidays/import",{ method:"POST", body: JSON.stringify(data), headers:{ "Content-Type":"application/json" }});
      load();
      alert("Toplu içe aktarım başarılı.");
    } catch (e) {
      alert("JSON parse hatası veya API hatası.");
    }
  }


  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Resmi Tatiller</div>
      <div className="flex gap-2 items-center">
        <select value={year} onChange={e => setYear(e.target.value)} className="px-3 py-2 rounded bg-white/10">
          <option>{new Date().getFullYear()}</option>
          <option>{new Date().getFullYear() + 1}</option>
        </select>
        <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="px-3 py-2 rounded bg-white/10"/>
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Ad (opsiyonel)" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={add} className="px-3 py-2 rounded bg-emerald-600 text-white">Ekle</button>
      </div>
      <div>
        <textarea placeholder='[{"date":"YYYY-MM-DD", "name":"Bayram"}] formatında JSON yapıştır' className="w-full h-24 bg-white/10 rounded p-2 text-xs font-mono"></textarea>
        <button onClick={()=> bulkImport((document.querySelector('textarea') as HTMLTextAreaElement).value)} className="px-3 py-2 rounded bg-white/20 text-xs">Toplu İçe Aktar</button>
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
