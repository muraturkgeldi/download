import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, Timestamp, doc, getDoc } from "firebase/firestore";

export async function GET(){
  const now = Date.now();
  const since5m = Timestamp.fromDate(new Date(now - 5*60*1000));
  const s = await getDocs(query(collection(db,"metrics","print_latency","events"), where("at",">=", since5m)));
  const arr = s.docs.map(d => (d.data() as any).ms || 0);
  const print5mAvg = arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0;

  // EOD bugünü
  const day = new Date().toISOString().slice(0,10);
  const eodSnap = await getDoc(doc(db,"eod", day));
  const eodStatus = eodSnap.exists() ? ((eodSnap.data() as any).status || "open") : "open";

  // Bugün sevkiyat modu sayıları (varsa shipments koleksiyonu “createdAt” alanlı)
  const since0 = Timestamp.fromDate(new Date(new Date().setHours(0,0,0,0)));
  const until0 = Timestamp.fromDate(new Date(new Date().setHours(24,0,0,0)));
  const sh = await getDocs(query(collection(db,"shipments"), where("createdAt",">=", since0), where("createdAt","<", until0)));
  let shipInternal=0, shipContainer=0, shipCourier=0;
  sh.docs.forEach(d=>{
    const m = (d.data() as any).mode;
    if (m==="INTERNAL") shipInternal++;
    else if (m==="CONTAINER") shipContainer++;
    else if (m==="COURIER") shipCourier++;
  });

  return NextResponse.json({
    ok:true,
    print5mAvg,
    eodStatus,
    ship: { internal: shipInternal, container: shipContainer, courier: shipCourier }
  });
}
