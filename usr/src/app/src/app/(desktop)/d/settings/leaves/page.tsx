"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { addDoc, collection, getDocs, query, where, updateDoc, doc } from "firebase/firestore";

export default function LeavesPage(){
  const [rows,setRows]=useState<any[]>([]);
  const [userId,setUserId]=useState(""); const [start,setStart]=useState(""); const [end,setEnd]=useState("");
  const [type,setType]=useState("annual"); const [reason,setReason]=useState("");

  async function load(){ const s=await getDocs(collection(db,"leaves")); setRows(s.docs.map(d=>({id:d.id,...(d.data() as any)}))); }
  useEffect(()=>{ load(); },[]);

  async function add(){
    await addDoc(collection(db,"leaves"), { userId, start, end, type, reason, status:"pending", createdAt:new Date() });
    setUserId(""); setStart(""); setEnd(""); setReason(""); load();
  }
  async function approve(id:string){ await updateDoc(doc(db,"leaves",id),{ status:"approved" }); load(); }
  async function reject(id:string){ await updateDoc(doc(db,"leaves",id),{ status:"rejected" }); load(); }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">İzin Yönetimi</div>
      <div className="grid grid-cols-5 gap-2">
        <input placeholder="Kullanıcı ID" value={userId} onChange={e=>setUserId(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
        <select value={type} onChange={e=>setType(e.target.value)} className="px-2 py-1 rounded bg-white/10">
          <option value="annual">Yıllık</option><option value="sick">Rapor</option><option value="unpaid">Ücretsiz</option><option value="other">Diğer</option>
        </select>
        <input type="date" value={start} onChange={e=>setStart(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
        <input type="date" value={end} onChange={e=>setEnd(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
        <input placeholder="Açıklama" value={reason} onChange={e=>setReason(e.target.value)} className="px-2 py-1 rounded bg-white/10"/>
      </div>
      <button onClick={add} className="px-3 py-2 rounded bg-emerald-600">Ekle (onaya düş)</button>

      <table className="w-full mt-4">
        <thead className="bg-white/5"><tr><th>User</th><th>Tür</th><th>Başlangıç</th><th>Bitiş</th><th>Durum</th><th></th></tr></thead>
        <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10">
              <td className="px-2 py-1">{r.userId}</td>
              <td className="px-2 py-1">{r.type}</td>
              <td className="px-2 py-1">{r.start}</td>
              <td className="px-2 py-1">{r.end}</td>
              <td className="px-2 py-1">{r.status}</td>
              <td className="px-2 py-1 text-right">
                {r.status==="pending" && (
                  <>
                    <button onClick={()=>approve(r.id)} className="px-2 py-1 rounded bg-emerald-600 mr-2">Onay</button>
                    <button onClick={()=>reject(r.id)} className="px-2 py-1 rounded bg-rose-600">Ret</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
