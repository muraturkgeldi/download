"use client";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

function zscore(xs:number[]){
  const n=xs.length; const mu=xs.reduce((a,b)=>a+b,0)/Math.max(1,n);
  const sd=Math.sqrt(xs.reduce((t,x)=> t+(x-mu)**2,0)/Math.max(1,n-1))||1;
  return xs.map(x=> (x-mu)/sd);
}
function iqrOutliers(xs:number[]){
  const s=[...xs].sort((a,b)=>a-b);
  const q1=s[Math.floor(s.length*0.25)]||0, q3=s[Math.floor(s.length*0.75)]||0;
  const iqr=q3-q1, lo=q1-1.5*iqr, hi=q3+1.5*iqr;
  return { lo, hi };
}

export default function Correlation(){
  const [rows,setRows]=useState<{uid:string; score:number; moves:number}[]>([]);
  useEffect(()=>{ (async()=>{
    const scores = (await getDocs(collection(db,"user_scores")))
      .docs.map(d=>({ uid:d.id, score:(d.data() as any).score||0 }));
    const moves = (await getDocs(collection(db,"stock_ledger")))
      .docs.reduce((m,d)=>{ const r=d.data() as any; if(r.by) { m[r.by]=(m[r.by]||0)+1; } return m; }, {} as Record<string,number>);
    setRows(scores.map(s=> ({ uid:s.uid, score:s.score, moves:moves[s.uid]||0 })));
  })(); },[]);

  const r = (()=>{
    if (rows.length < 2) return 0;
    const xs=rows.map(r=>r.score), ys=rows.map(r=>r.moves);
    const n=xs.length||1; const mx=xs.reduce((a,b)=>a+b,0)/n, my=ys.reduce((a,b)=>a+b,0)/n;
    const num = xs.reduce((t,xi,i)=> t+(xi-mx)*(ys[i]-my),0);
    const den = Math.sqrt(xs.reduce((t,xi)=> t+(xi-mx)**2,0) * ys.reduce((t,yi)=> t+(yi-my)**2,0)) || 1;
    if (den === 0) return 0;
    return num/den;
  })();

  const zs = zscore(rows.map(r=> r.moves));
  const { lo, hi } = iqrOutliers(rows.map(r=> r.moves));

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Eğitim–Üretim Korelasyonu</div>
      <div className={`text-xs ${r>0.5?'text-emerald-400':r>0.2?'text-amber-300':'text-white/70'}`}>Pearson r: {r.toFixed(2)}</div>
      <div className="rounded-2xl border border-white/10 p-3">
        <table className="w-full text-xs">
          <thead className="bg-white/5"><tr><th>Kullanıcı</th><th>Puan</th><th>Hareket</th></tr></thead>
          <tbody>{rows.map((r,i)=><tr key={r.uid}><td>{r.uid}</td><td className="text-center">{r.score}</td><td className={`text-center ${ (rows[i].moves<lo||rows[i].moves>hi) ? "text-rose-300 font-semibold" : ""}`}>{r.moves}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
