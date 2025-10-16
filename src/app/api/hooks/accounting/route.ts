import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/firebase/config";
import { collection, addDoc, doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";

async function slack(text:string){
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return;
  await fetch(url, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ text }) });
}

function verifySig(raw:string, sig:string|null, secret:string){
  if (!sig) return false;
  const h = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(sig));
}

export async function POST(req:Request){
  const secret = process.env.ACCOUNTING_WEBHOOK_SECRET!;
  const raw = await req.text(); // imza için raw body
  const sig = (req.headers.get("x-signature")||"").trim();
  if (!verifySig(raw, sig, secret)) {
    await slack(`:no_entry: *Muhasebe webhook BAD SIGNATURE* (INBOUND)\nRawLen: ${raw.length}`);
    return NextResponse.json({ ok:false, error:"bad-signature" }, { status: 401 });
  }

  const body = JSON.parse(raw);
  const { opId, shipmentId, externalId, invoiceNo, status } = body;

  if (!shipmentId && !opId) {
    await slack(`:warning: *Muhasebe webhook eksik alan* (INBOUND)\nBody: \`${raw.slice(0,500)}...\``);
    return NextResponse.json({ ok:false, error:"missing-keys" }, { status: 400 });
  }

  // idempotent yazım
  await setDoc(doc(db,"acc_inbound", opId||`in_${shipmentId}`), {
    shipmentId, externalId, invoiceNo, status, at: serverTimestamp()
  }, { merge:true });

  if (shipmentId){
    await updateDoc(doc(db,"shipments", shipmentId), {
      accounting: { externalId, invoiceNo, status, at: serverTimestamp() }
    }, { merge: true });
  }

  const logKey = `acc_in_${shipmentId||opId||"na"}`;
  await setDoc(doc(db,"webhook_attempts", logKey), {
    last: serverTimestamp(), dir:"in", lastPayload: body
  }, { merge:true });
  await addDoc(collection(db,"webhook_attempts", logKey, "events"), {
    at: serverTimestamp(), data: body
  });


  return NextResponse.json({ ok:true });
}
