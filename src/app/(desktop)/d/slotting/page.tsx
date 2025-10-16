"use client";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function SlottingPage(){
  const [rules,setRules]=useState<any[]>([]);
  const [locs,setLocs]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"slotting_rules"), s=> setRules(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);
  useEffect(()=> onSnapshot(collection(db,"loc_index"),      s=> setLocs(s.docs.map(d=>({id:d.id, ...(d.data() as any)}))) ),[]);

  // RULE form
  const [skuPrefix,setSkuPrefix]=useState(""); const [zones,setZones]=useState("");
  const [minv,setMinv]=useState(""); const [maxv,setMaxv]=useState("");
  async function saveRule(){
    const id = (skuPrefix||"GEN").toUpperCase();
    await setDoc(doc(db,"slotting_rules", id), {
      skuPrefix: id,
      preferZones: zones.split(",").map(z=>z.trim()).filter(Boolean),
      pickMin: Number(minv||0),
      pickMax: Number(maxv||0)
    }, { merge:true });
    setSkuPrefix(""); setZones(""); setMinv(""); setMaxv("");
  }

  // LOC form + kapasite
  const [loc,setLoc]=useState(""); const [type,setType]=useState<"PICK"|"RESERVE">("PICK");
  const [zone,setZone]=useState(""); const [seq,setSeq]=useState("");
  const [maxUnits,setMaxUnits]=useState(""); const [maxWeight,setMaxWeight]=useState(""); const [maxCube,setMaxCube]=useState("");
  const [allowSkus,setAllowSkus]=useState(""); // CSV
  async function saveLoc(){
    const id = (loc||"").toUpperCase(); if (!id) return;
    await setDoc(doc(db,"loc_index", id), {
      loc:id, type, zone: zone||null, seq: Number(seq||0),
      maxUnits: maxUnits? Number(maxUnits): null,
      maxWeight: maxWeight? Number(maxWeight): null,
      maxCube: maxCube? Number(maxCube): null,
      allowSkus: allowSkus? allowSkus.split(",").map(s=>s.trim().toUpperCase()).filter(Boolean) : null
    }, { merge:true });
    setLoc(""); setZone(""); setSeq(""); setMaxUnits(""); setMaxWeight(""); setMaxCube(""); setAllowSkus("");
  }

  return (
    <div className="p-3 text-sm space-y-6">
      <div className="text-lg font-semibold">Slotting Kuralları</div>
      <div className="grid grid-cols-4 gap-2 max-w-5xl">
        <input value={skuPrefix} onChange={e=>setSkuPrefix(e.target.value)} placeholder="SKU Prefix (örn FG-1)" className="px-3 py-2 rounded bg-white/10"/>
        <input value={zones} onChange={e=>setZones(e.target.value)} placeholder="Prefer Zones (A,B,...)" className="px-3 py-2 rounded bg-white/10"/>
        <input value={minv} onChange={e=>setMinv(e.target.value)} placeholder="pickMin" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <input value={maxv} onChange={e=>setMaxv(e.target.value)} placeholder="pickMax" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <button onClick={saveRule} className="col-span-4 px-3 py-2 rounded bg-emerald-600">Kural Kaydet</button>
      </div>

      <div className="text-lg font-semibold">Lokasyon İndeksi + Kapasite</div>
      <div className="grid grid-cols-6 gap-2 max-w-5xl">
        <input value={loc} onChange={e=>setLoc(e.target.value)} placeholder="LOC" className="px-3 py-2 rounded bg-white/10"/>
        <select value={type} onChange={e=>setType(e.target.value as any)} className="px-3 py-2 rounded bg-white/10">
          <option value="PICK">PICK</option><option value="RESERVE">RESERVE</option>
        </select>
        <input value={zone} onChange={e=>setZone(e.target.value)} placeholder="Zone" className="px-3 py-2 rounded bg-white/10"/>
        <input value={seq} onChange={e=>setSeq(e.target.value)} placeholder="Seq" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <input value={maxUnits} onChange={e=>setMaxUnits(e.target.value)} placeholder="maxUnits" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <input value={maxWeight} onChange={e=>setMaxWeight(e.target.value)} placeholder="maxWeight(kg)" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <input value={maxCube} onChange={e=>setMaxCube(e.target.value)} placeholder="maxCube(dm³)" inputMode="numeric" className="px-3 py-2 rounded bg-white/10"/>
        <input value={allowSkus} onChange={e=>setAllowSkus(e.target.value)} placeholder="Allow SKUs (CSV)" className="col-span-3 px-3 py-2 rounded bg-white/10"/>
        <button onClick={saveLoc} className="col-span-2 px-3 py-2 rounded bg-emerald-600">Lokasyon Kaydet</button>
      </div>

      <div className="rounded-2xl border border-white/10 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-white/5">
            <tr><th className="px-2 py-1 text-left">Loc</th><th>Type</th><th>Zone</th><th>Seq</th><th>maxUnits</th><th>maxW</th><th>maxC</th></tr>
          </thead>
          <tbody>
            {locs.map(l=>(
              <tr key={l.id} className="border-t border-white/10">
                <td className="px-2 py-1">{l.id}</td>
                <td className="text-center">{l.type||"-"}</td>
                <td className="text-center">{l.zone||"-"}</td>
                <td className="text-center">{l.seq??"-"}</td>
                <td className="text-center">{l.maxUnits??"-"}</td>
                <td className="text-center">{l.maxWeight??"-"}</td>
                <td className="text-center">{l.maxCube??"-"}</td>
              </tr>
            ))}
            {!locs.length && <tr><td colSpan={7} className="px-2 py-6 text-center text-white/60">Lokasyon yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
