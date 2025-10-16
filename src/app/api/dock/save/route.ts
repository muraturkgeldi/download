import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, addDoc, getDocs, query, where, doc, getDoc } from "firebase/firestore";

export async function POST(req: Request){
  const body = await req.json();
  const { dockId, carrier, plate, ref, from:fromIso, to:toIso } = body||{};
  if(!dockId) return NextResponse.json({ok:false,error:"dockId"}, {status:400});

  const cfg = (await getDoc(doc(db,"org_settings","main"))).data() as any || {};
  const D = cfg.dock || {};
  const slot = Number(D.defaultSlotMins||60);
  const from = new Date(fromIso || Date.now()+30*60000);
  const to   = new Date(toIso   || from.getTime()+slot*60000);

  // buffer'lı aralık
  const fromBuf = new Date(from.getTime() - Number(D.prepBufferMins||15)*60000).toISOString();
  const toBuf   = new Date(to.getTime()   + Number(D.postBufferMins||10)*60000).toISOString();

  // aynı rampada bu aralığa çakışan randevular
  const q1 = query(
    collection(db,"appointments"),
    where("dockId","==", dockId),
    where("from","<",  toBuf),
    where("to",  ">",  fromBuf)
  );
  const s = await getDocs(q1);
  const limit = Number((D.capacity||{})[dockId] || 1);
  if (s.size >= limit) return NextResponse.json({ok:false,error:"capacity"}, {status:409});

  const docRef = await addDoc(collection(db,"appointments"), {
    dockId, carrier: carrier||"GENERIC", plate: plate||"", ref: ref||"",
    from: from.toISOString(), to: to.toISOString(),
    status:"scheduled", lateTolMins: Number(D.lateToleranceMins||20)
  });
  return NextResponse.json({ok:true, id: docRef.id});
}
