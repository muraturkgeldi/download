"use client";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { defaultCalendar, type WorkCalendar } from "@/lib/sla/worktime";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Settings = {
  pick: { aislePenalty:number };
  print: { dpi:number; maxWmm:number };
  ui: { voice:boolean; lang:"tr"|"en" };
}
const DEF:Settings = { pick:{ aislePenalty:8 }, print:{ dpi:203, maxWmm:60 }, ui:{ voice:true, lang:"tr" } };

export default function SettingsPage(){
  const [s,setS]=useState<Settings>(DEF);
  const [calendar, setCalendar] = useState<WorkCalendar>(defaultCalendar);
  const [newHoliday, setNewHoliday] = useState("");
  const ref = doc(db,"settings","general");

  useEffect(()=>{ (async()=>{
    const x = await getDoc(ref);
    if (x.exists()) setS({ ...DEF, ...(x.data() as any) });
    const calSnap = await getDoc(doc(db,"settings","calendar"));
    if (calSnap.exists()) setCalendar(calSnap.data() as WorkCalendar);
  })(); },[ref]);

  async function save(){ 
    await setDoc(ref, s, { merge:true }); 
    await setDoc(doc(db,"settings","calendar"), calendar, { merge:true });
    alert("Ayarlar kaydedildi ✅");
  }
  
  function updateShift(i:number,key:string,val:any){
    const newShifts = [...calendar.shifts];
    (newShifts[i] as any)[key]=val;
    setCalendar({...calendar,shifts:newShifts});
  }

  if (!s) return <div>Yükleniyor...</div>;

  return (
    <div className="p-4 text-sm space-y-4">
      <div className="text-lg font-semibold">Genel Ayarlar</div>

      <section className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <div className="text-xs opacity-70">Rota: Koridor Geçiş Cezası</div>
          <input type="number" value={s.pick.aislePenalty}
            onChange={e=> setS(p=>({ ...p, pick:{ ...p.pick, aislePenalty:Number(e.target.value) }}))}
            className="px-3 py-2 bg-white/10 rounded"/>
        </label>

        <label className="space-y-1">
          <div className="text-xs opacity-70">Yazdırma: Maks. Barkod Genişliği (mm)</div>
          <input type="number" value={s.print.maxWmm}
            onChange={e=> setS(p=>({ ...p, print:{ ...p.print, maxWmm:Number(e.target.value) }}))}
            className="px-3 py-2 bg-white/10 rounded"/>
        </label>

        <label className="space-y-1">
          <div className="text-xs opacity-70">Yazdırma: DPI</div>
          <input type="number" value={s.print.dpi}
            onChange={e=> setS(p=>({ ...p, print:{ ...p.print, dpi:Number(e.target.value) }}))}
            className="px-3 py-2 bg-white/10 rounded"/>
        </label>

        <label className="space-y-1">
          <div className="text-xs opacity-70">UI: Sesli Uyarı</div>
          <select value={String(s.ui.voice)} onChange={e=> setS(p=>({ ...p, ui:{ ...p.ui, voice: e.target.value==="true" }}))}
            className="px-3 py-2 bg-white/10 rounded">
            <option value="true">Açık</option><option value="false">Kapalı</option>
          </select>
        </label>

        <label className="space-y-1">
          <div className="text-xs opacity-70">Dil</div>
          <select value={s.ui.lang} onChange={e=> setS(p=>({ ...p, ui:{ ...p.ui, lang: e.target.value as any }}))}
            className="px-3 py-2 bg-white/10 rounded">
            <option value="tr">Türkçe</option><option value="en">English</option>
          </select>
        </label>
      </section>

      <h2 className="text-lg font-semibold mt-6">🗓️ Çalışma Takvimi</h2>
      <div className="border p-3 rounded-lg space-y-3">
        <label className="block">
          Mod:
          <select
            className="bg-gray-800 ml-2"
            value={calendar.mode}
            onChange={(e)=>setCalendar({...calendar, mode:e.target.value as any})}
          >
            <option value="standard">Standart (08:00–18:00)</option>
            <option value="shifted">Vardiyalı</option>
          </select>
        </label>

        {calendar.mode==="shifted" && (
          <div className="space-y-2">
            {calendar.shifts.map((s,i)=>(
              <div key={i} className="border p-2 rounded">
                <input
                  value={s.name}
                  onChange={(e)=>updateShift(i,"name",e.target.value)}
                  placeholder="Vardiya adı"
                />
                <input
                  type="time"
                  value={s.start}
                  onChange={(e)=>updateShift(i,"start",e.target.value)}
                />
                <input
                  type="time"
                  value={s.end}
                  onChange={(e)=>updateShift(i,"end",e.target.value)}
                />
              </div>
            ))}
            <Button onClick={()=>setCalendar({...calendar,shifts:[...calendar.shifts,{name:"Yeni",start:"08:00",end:"17:00",activeDays:[1,2,3,4,5]}]})}>
              ➕ Yeni Vardiya
            </Button>
          </div>
        )}

        <div>
          <h3 className="font-semibold mb-2">Tatil Günleri</h3>
          <ul className="space-y-1">
            {calendar.holidays.map((h)=>(
              <li key={h} className="flex justify-between">
                <span>{h}</span>
                <Button variant="destructive" size="sm" onClick={()=>{
                  setCalendar({...calendar,holidays:calendar.holidays.filter(x=>x!==h)});
                }}>Kaldır</Button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 mt-2">
            <Input type="date" value={newHoliday} onChange={(e)=>setNewHoliday(e.target.value)}/>
            <Button onClick={()=>{
              if(newHoliday) setCalendar({...calendar,holidays:[...calendar.holidays,newHoliday]});
              setNewHoliday("");
            }}>Ekle</Button>
          </div>
        </div>
      </div>

      <Button className="mt-4 bg-emerald-600" onClick={save}>Kaydet</Button>
    </div>
  );
}
