"use client";
import { Line } from "react-chartjs-2";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useMemo, useState, useRef } from "react";
import { Chart as ChartJS } from "chart.js";
import annotationPlugin from "chartjs-plugin-annotation";
ChartJS.register(annotationPlugin);


export default function Weekly(){
  const [rows,setRows]=useState<any[]>([]);
  const [dept,setDept]=useState<string>(""); 
  const [role,setRole]=useState<string>("");
  const [userMeta,setUserMeta]=useState<Record<string,{dept?:string;role?:string}>>({});
  const ref = useRef<any>(null);

  useEffect(()=> {
    const since = new Date(Date.now()-7*24*3600e3);
    return onSnapshot(query(collection(db,"stock_ledger"), where("at",">=", since)), s=>{
      setRows(s.docs.map(d=>({id:d.id, ...(d.data() as any)})));
    });
  },[]);
  
  useEffect(()=> onSnapshot(collection(db,"users"), s=>{
    const m: any = {}; s.docs.forEach(d=> m[d.id]=d.data()); setUserMeta(m);
  }),[]);

  const filtered = useMemo(() => rows.filter(r=>{
    const m = userMeta[r.by]||{};
    return (!dept || m.dept===dept) && (!role || m.role===role);
  }), [rows, userMeta, dept, role]);

  const byDay = useMemo(()=>{
    const m:Record<string,number>={}; // ISO gün -> toplam hareket adedi
    filtered.forEach(r=>{
      const d = (r.at?.toDate?.()||new Date()).toISOString().slice(0,10);
      m[d]=(m[d]||0)+1;
    });
    const days=[...Array(7)].map((_,i)=>{
      const d=new Date(Date.now()-(6-i)*24*3600e3).toISOString().slice(0,10);
      return { d, v:m[d]||0 };
    });
    return days;
  },[filtered]);
  
  async function downloadPdf(uid:string){
    const url = ref.current?.toBase64Image?.() || "";
    const r = await fetch(`/api/report/user/${uid}`, { method:"POST", body: JSON.stringify({ chartPng:url }) });
    const blob = await r.blob(); const a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download=`report_${uid}.pdf`; a.click();
  }

  const data={ labels: byDay.map(x=>x.d), datasets:[{ label:"Hareket Adedi", data: byDay.map(x=>x.v) }]};

  const target = 120;
  const warn = 60;

  const options: any = {
    plugins: {
      annotation: {
        annotations: {
          target: { type:"line", yMin:target, yMax:target, borderColor:"rgba(0,200,140,0.8)", borderWidth:2, label:{ enabled:true, content:`Hedef ${target}` } },
          warn:   { type:"line", yMin:warn, yMax:warn, borderColor:"rgba(255,180,0,0.8)", borderWidth:2, label:{ enabled:true, content:`Uyarı ${warn}` } }
        }
      },
      legend:{ display:false }
    }
  };
  
  return (
    <div className="p-4 space-y-3">
      <div className="text-lg font-semibold">Haftalık KPI</div>
      <div className="flex gap-2">
        <select value={dept} onChange={e=>setDept(e.target.value)} className="px-2 py-1 bg-white/10 rounded">
          <option value="">Tüm Departmanlar</option>
          <option>PACK</option><option>WIP</option><option>FG</option>
        </select>
        <select value={role} onChange={e=>setRole(e.target.value)} className="px-2 py-1 bg-white/10 rounded">
          <option value="">Tüm Roller</option>
          <option value="operator">operator</option>
          <option value="supervisor">supervisor</option>
        </select>
      </div>
      <Line ref={ref} data={data} options={options}/>
      <button onClick={()=>downloadPdf("some_user_id")} className="px-3 py-2 rounded bg-white/10">PDF İndir</button>
    </div>
  );
}
