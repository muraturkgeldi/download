"use client";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Metrics(){
  const [users,setUsers]=useState<any[]>([]);
  const [scores,setScores]=useState<any[]>([]);
  
  useEffect(()=>{
    const unsub1 = onSnapshot(collection(db,"user_scores"), s=> setScores(s.docs.map(d=>({id:d.id,...d.data()}))));
    // This is a simplified query. For production, you might need a more complex setup
    // to correctly count trainings per user, possibly using a subcollection count or a summary field.
    const unsub2 = onSnapshot(collection(db,"user_training"), s=> setUsers(s.docs.map(d=>({id:d.id,...d.data()}))));
    return ()=>{unsub1();unsub2();}
  },[]);

  const rows = scores.map(s=>({
    id:s.id,
    score:s.score,
    level:s.level,
    trainings:(users.find(u=>u.id===s.id)?.runsCount)||0
  }));

  return (
    <div className="p-4 space-y-3 text-sm">
      <div className="text-lg font-semibold">Eğitim & Performans KPI</div>
      <table className="w-full text-xs border border-white/10">
        <thead className="bg-white/5">
          <tr><th className="px-2 py-1">Kullanıcı</th><th>Puan</th><th>Seviye</th><th>Tamamlanan Eğitim</th></tr>
        </thead>
        <tbody>
          {rows.map(r=>(
            <tr key={r.id} className="border-t border-white/10 text-center">
              <td className="py-1">{r.id.substring(0,12)}...</td><td>{r.score}</td><td>{r.level}</td><td>{r.trainings}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
