import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { argoxHS } from "@/lib/print/argox-status";

export async function POST(){
  const s = await getDoc(doc(db,"org_settings","main"));
  const pools = s.data()?.printers?.argoxPools||[];
  const result:any[]=[];

  for (const p of pools){
    for (const m of p.members){
      let up = false;
      try {
        await argoxHS(m.host, m.port, 1500);
        up = true;
      } catch {}
      result.push({ pool: p.pool, name: m.name, up });
      m.down = !up; // Update in-memory object
    }
  }

  // Update Firestore with the new health status
  if (pools.length > 0) {
    await updateDoc(doc(db, "org_settings", "main"), { 
      "printers.argoxPools": pools,
      "printers.pingAt": new Date().toISOString() 
    });
  }
  
  return NextResponse.json({ ok:true, result });
}
