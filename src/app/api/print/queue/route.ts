import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { addDoc, collection, serverTimestamp, updateDoc, doc, getDoc } from "firebase/firestore";
import { sendRawToPrinter } from "@/lib/print/raw-argox";
import { explainIpp } from "@/lib/print/ipp-errors";
import { scanAssetNames } from "@/lib/labels/scan-assets";
import { withRetry, postWebhook } from "@/lib/hooks/webhook";


export async function POST(req:Request){
  const { lang, payload, profile, meta } = await req.json();
  const assets = scanAssetNames(payload||"");
  
  const ref = await addDoc(collection(db,"print_jobs"), {
    at: serverTimestamp(), lang, profile, payload, meta: { ...meta, assets }, status:"queued", retries: 0
  });

  const hook = (await getDoc(doc(db,"org_settings","main"))).data()?.webhooks?.printJob;

  try{
    if (profile?.host && profile?.port){
        const raw = Buffer.from(payload, "utf8");
        const r = await sendRawToPrinter(profile.host, profile.port, raw, { timeoutMs: 5000, retries: 4 });
        if (!r.ok) throw new Error(r.error);
    }
    // ... other printer protocols
    await updateDoc(doc(db,"print_jobs", ref.id), { status:"sent", sentAt: serverTimestamp() });
    
    if (hook?.enabled) await withRetry(()=>postWebhook(hook.url, hook.secret, { id: ref.id, status:"sent", profile, lang, at: Date.now(), meta }));

    return NextResponse.json({ ok:true, id: ref.id });
  }catch(e:any){
    const friendly = e?.code ? explainIpp(e.code, e.message) : String(e?.message||e);
    await updateDoc(doc(db,"print_jobs", ref.id), { status:"error", error: friendly, failAt: serverTimestamp() });

    if (hook?.enabled) await withRetry(()=>postWebhook(hook.url, hook.secret, { id: ref.id, status:"error", error: friendly, at: Date.now(), meta }));

    return NextResponse.json({ ok:false, id: ref.id, error: friendly }, { status: 500 });
  }
}

export async function DELETE(req:Request){
  const { id } = await req.json();
  await updateDoc(doc(db,"print_jobs", id), { status:"canceled", canceledAt: serverTimestamp() });
  return NextResponse.json({ ok:true });
}

export async function PATCH(req:Request){
  const { id } = await req.json();
  const s = await getDoc(doc(db,"print_jobs", id));
  if (!s.exists()) return NextResponse.json({ ok:false, error:"not-found" },{status:404});
  const r:any = s.data();
  if (r.status==="sent") return NextResponse.json({ ok:false, error:"already-sent" },{status:400});

  // Re-queue it (or send directly)
  await updateDoc(doc(db,"print_jobs", id), { status:"queued", resentAt: serverTimestamp(), retries: (r.retries||0)+1 });
  return NextResponse.json({ ok:true });
}
