import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

export async function POST(req:Request){
  const { sessionId, code, printerIp } = await req.json();
  const tpl = await getDoc(doc(db,"zpl_templates","cc_seal_label"));
  if(!tpl.exists()) return NextResponse.json({ok:false,error:"tpl"}, {status:404});
  let zpl = (tpl.data() as any).body as string;
  const payload = JSON.stringify({ t:"cc_seal", sid: sessionId, code });
  zpl = zpl.replaceAll("{SESSION_ID}", sessionId).replaceAll("{CODE}", code).replaceAll("{PAYLOAD}", payload);
  await fetch((process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000') + "/api/print/queue", {
    method:"POST", body: JSON.stringify({ type:"zpl", payload: zpl, printerIp })
  });
  return NextResponse.json({ ok:true });
}
