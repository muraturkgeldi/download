"use client";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function Leaderboard(){
  const [rows,setRows]=useState<any[]>([]);
  useEffect(()=> onSnapshot(query(collection(db,"user_scores"), orderBy("score","desc"), limit(10)), s=> setRows(s.docs.map(d=>({id:d.id,...d.data()})))),[]);
  
  if (!rows.length) return null;
  
  return (
    <div className="p-3 bg-black/30 rounded-xl space-y-2">
      <div className="font-semibold">🏆 En İyiler</div>
      {rows.map((r,i)=>(
        <div key={r.id} className="flex justify-between text-xs">
          <div>{i+1}. {r.id.substring(0,10)}...</div>
          <div className="font-semibold text-emerald-400">{r.score}p</div>
        </div>
      ))}
    </div>
  );
}
