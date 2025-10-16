import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, where, query, doc, getDoc } from "firebase/firestore";

export async function GET(){
  const cfg=(await getDoc(doc(db,"org_settings","main"))).data() as any||{};
  const D=cfg.dock||{};
  const docks=Object.keys(D.capacity||{});
  const now=new Date();
  const horizon=new Date(now.getTime()+8*60*60*1000); // 8 saat

  const sugg:any[]=[];
  for(const dockId of docks){
    const q=query(collection(db,"appointments"),where("dockId","==",dockId));
    const s=await getDocs(q);
    const times=s.docs.map(d=>({from:new Date((d.data() as any).from),to:new Date((d.data() as any).to)}))
                      .sort((a,b)=>a.from.getTime()-b.from.getTime());
    let cur=now;
    for(const t of times){
      if((t.from.getTime()-cur.getTime())>=(D.defaultSlotMins||60)*60000){
        sugg.push({dockId,from:cur.toISOString(),to:new Date(cur.getTime()+(D.defaultSlotMins||60)*60000).toISOString()});
        break;
      }
      cur=new Date(Math.max(cur.getTime(),t.to.getTime()));
    }
    if(cur<horizon) sugg.push({dockId,from:cur.toISOString(),to:new Date(cur.getTime()+(D.defaultSlotMins||60)*60000).toISOString()});
  }
  return NextResponse.json({ok:true,suggestions:sugg});
}
