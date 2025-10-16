import { NextResponse } from "next/server";
import { getDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

// Mock for sendToPrinter for compilation
const sendToPrinter = async (zpl: string, printerId: string) => {
    console.log(`Printing to ${printerId}:\n${zpl}`);
    // In a real app, this would talk to the print service/hardware
    return Promise.resolve();
};

export async function POST(req:Request){
  const { woId } = await req.json();
  const snap = await getDoc(doc(db,"work_orders",woId));
  if(!snap.exists()) return NextResponse.json({ok:false,msg:"WO not found"}, {status: 404});
  const r:any = snap.data();

  const label = `
^XA
^FO30,30^A0N,40,40^FD${r.sku} ${r.qty} adet^FS
^FO30,80^BY2^BCN,80,Y,N,N
^FD${r.sku}-${r.moveTo}^FS
^FO30,180^A0N,30,30^FD${r.moveFrom}->${r.moveTo}^FS
^XZ
`;
  await sendToPrinter(label, r.printer || "ARGOX-MAIN");
  return NextResponse.json({ok:true});
}
