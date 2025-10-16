import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, Timestamp } from "firebase/firestore";
export async function GET(){
  const since = Timestamp.fromDate(new Date(Date.now()-5*60*1000));
  const s = await getDocs(query(collection(db,"metrics","print_latency","events"), where("at",">=", since)));
  const arr = s.docs.map(d=>(d.data() as any).ms||0);
  const avg = arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0;
  return NextResponse.json({ ok:true, printLatency5mAvg: avg });
}
