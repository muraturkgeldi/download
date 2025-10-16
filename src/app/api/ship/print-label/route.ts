import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

let printBusy = false;
const DEBOUNCE_MS = 1500;

export async function safePrint(job: any) {
  if (printBusy) {
    console.warn("Print busy, job delayed");
    return;
  }
  printBusy = true;
  try {
    await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/print/queue`, {
      method: "POST",
      body: JSON.stringify(job),
    });
  } finally {
    setTimeout(() => (printBusy = false), DEBOUNCE_MS);
  }
}


export async function POST(req:Request){
  const { packageId, printerIp } = await req.json();

  const today = new Date().toISOString().slice(0,10);
  const eod = await getDoc(doc(db,"eod", today));
  if (!eod.exists() || (eod.data() as any).status!=="closed"){
    return NextResponse.json({ ok:false, error:"EOD_NOT_CLOSED" }, { status: 409 });
  }

  const p = await getDoc(doc(db,"packages", packageId));
  if(!p.exists()) return NextResponse.json({ok:false},{status:404});
  const r:any=p.data();
  // ZPL şablonu minimal
  const zpl = `^XA^PW600^LH20,20^FO20,20^A0N,28,28^FDPKG:${r.code} SHIP:${r.shipmentId}^FS^FO20,70^BCN,80,Y,N,N^FD${r.code}^FS^XZ`;
  
  await safePrint({ type:"zpl", payload:zpl, printerIp });

  return NextResponse.json({ ok:true });
}
