
"use client";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function TrainingTour(){
  const forkId = "FORK001"; // cihazdan/oturumdan al
  const [req,setReq]=useState(false);
  useEffect(()=> onSnapshot(doc(db,"training_flags",forkId), s=> setReq(Boolean(s.data()?.required))),[forkId]);
  if(!req) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 grid place-items-center">
      <div className="bg-white text-black rounded-2xl p-6 max-w-md space-y-3">
        <div className="text-lg font-semibold">Güvenli Sürüş Eğitimi</div>
        <ol className="list-decimal pl-5 text-sm space-y-2">
          <li>Belirlenmiş bölgelerde hız limitlerine uy.</li>
          <li>Korna ve ikaz işaretlerini kullan.</li>
          <li>Dönüşlerde yavaşla, yayalara öncelik ver.</li>
        </ol>
        <button
          onClick={()=> setDoc(doc(db,"training_flags",forkId), { required:false }, { merge:true })}
          className="px-4 py-2 rounded bg-emerald-600 text-white">Anladım, devam et</button>
      </div>
    </div>
  );
}
