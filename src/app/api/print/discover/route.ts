import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { sendRawToPrinter } from "@/lib/print/raw-argox";

async function zplProbe(host:string, port:number){
  try{
    // Status ve config sorguları (Zebra uyumlu cihazlarda)
    // ~HI (config dump), ~HS (status), ^XA^HH^XZ (help)
    await sendRawToPrinter(host, port, Buffer.from("~HS\n")); // bazı cihazlar CR/LF ister
    return { ok:true, lang:"ZPL", dpi:203, maxW:832, speed:4, darkness:15 }; // pratikte parse et
  }catch{ return null; }
}
async function tsplProbe(host:string, port:number){
  try{
    // TSPL: TEST, AUTO STATUS?
    await sendRawToPrinter(host, port, Buffer.from("SIZE 100 mm, 50 mm\nSPEED 4\nDENSITY 10\nCLS\n"));
    return { ok:true, lang:"TSPL", dpi:203, maxW:812, speed:4, darkness:10 };
  }catch{ return null; }
}
async function pplbProbe(host:string, port:number){
  try{
    await sendRawToPrinter(host, port, Buffer.from("N\nA50,50,0,3,1,1,N,\"PING\"\nP1\n"));
    return { ok:true, lang:"PPLB", dpi:203, maxW:800, speed:3, darkness:10 };
  }catch{ return null; }
}

export async function POST(req:Request){
  const { id, host, port } = await req.json();

  const s = await getDoc(doc(db,"printers", id));
  const last = s.data()?.discoveredAt || 0;
  if (Date.now() - last < 24*60*60*1000){
    return NextResponse.json({ ok:true, cap: s.data()?.capabilities, cached:true });
  }

  const z = await zplProbe(host, port);
  const t = z?null: await tsplProbe(host, port);
  const p = (z||t) ? null : await pplbProbe(host, port);
  const cap = z||t||p || { ok:false };
  if (cap.ok){
    await updateDoc(doc(db,"printers", id), { capabilities: cap, discoveredAt: Date.now() });
    return NextResponse.json({ ok:true, cap });
  }
  return NextResponse.json({ ok:false, error:"no-protocol" }, { status:500 });
}
