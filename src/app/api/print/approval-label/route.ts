import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

export async function POST(req:Request){
  const { sessionId, role, code, printerIp } = await req.json();
  const templateId = sessionId === "__EOD__" ? "eod_approval_label" : "cc_seal_label";
  
  const tpl = await getDoc(doc(db,"zpl_templates", templateId));
  if(!tpl.exists()) {
     // Fallback if template doesn't exist.
    const fallbackZpl = `^XA^PW600^LH20,20^FO20,20^A0N,28,28^FDOnay Kodu: ${role?.toUpperCase()}^FS^FO20,60^A0N,36,36^FD${code}^FS^FO20,110^A0N,24,24^FDSession: ${sessionId}^FS^FO20,150^BQN,2,5^FDQA,${JSON.stringify({t:"approval",sid:sessionId,role,code})}^FS^XZ`;
    await fetch((process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000') + "/api/print/queue", {
        method:"POST",
        body: JSON.stringify({ type:"zpl", payload: fallbackZpl, printerIp })
    });
    return NextResponse.json({ ok:true, warning: "template_not_found" });
  }

  let zpl = (tpl.data() as any).body as string;
  const payload = JSON.stringify({ t: "approval", sid: sessionId, role, code });
  zpl = zpl.replaceAll("{SESSION_ID}", sessionId)
           .replaceAll("{CODE}", code)
           .replaceAll("{ROLE}", role?.toUpperCase() || "")
           .replaceAll("{PAYLOAD}", payload);

  await fetch((process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000') + "/api/print/queue", {
    method:"POST", body: JSON.stringify({ type:"zpl", payload: zpl, printerIp })
  });
  
  return NextResponse.json({ ok:true });
}
