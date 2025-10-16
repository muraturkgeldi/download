"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export default function WaveBuilder(){
  const [customer,setCustomer]=useState(""); const [due,setDue]=useState(""); const [zone,setZone]=useState("");
  const [maxLines,setMax]=useState("100");
  const [waveId,setWaveId]=useState<string>(""); const [eta,setEta]=useState<string>("—");


  async function build(){
    const call = httpsCallable(getFunctions(app),"buildWave");
    const r:any = await call({ filter:{ customer: customer||null, dueBefore: due||null, maxLines: Number(maxLines||0)||null, zone: zone||null }});
    alert(`Wave: ${r.data.waveId} — Pick görev: ${r.data.tasks}`);
  }

  async function calcEta(){
    if(!waveId) return alert("Wave ID gir");
    const call = httpsCallable(getFunctions(app),"estimateWaveEta");
    const r:any = await call({ waveId });
    setEta(`${r.data.etaMin} dk (ekip:${r.data.crew}, hız:${r.data.spm.toFixed(2)} satır/dk)`);
  }

  return (
    <div className="p-4 text-sm space-y-3">
      <div className="text-lg font-semibold">Wave Builder</div>
      <div className="grid grid-cols-4 gap-2">
        <input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Müşteri (ops.)" className="px-3 py-2 rounded bg-white/10"/>
        <input value={due} onChange={e=>setDue(e.target.value)} type="date" className="px-3 py-2 rounded bg-white/10"/>
        <input value={zone} onChange={e=>setZone(e.target.value)} placeholder="Zone (ops.)" className="px-3 py-2 rounded bg-white/10"/>
        <input value={maxLines} onChange={e=>setMax(e.target.value)} placeholder="Max Lines" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
      </div>
      <button onClick={build} className="px-3 py-2 rounded bg-emerald-600">Wave Oluştur</button>

      <div className="flex gap-2 items-center">
        <input value={waveId} onChange={e=>setWaveId(e.target.value)} placeholder="Wave ID" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={calcEta} className="px-3 py-2 rounded bg-white/10">ETA Hesapla</button>
        <span className="opacity-80">ETA: {eta}</span>
      </div>
    </div>
  );
}
