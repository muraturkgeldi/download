import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, query, where, getDocs, updateDoc, doc } from "firebase/firestore";
import crypto from "crypto";

function verify(sig:string, ts:string, raw:string){
  const age = Math.abs(Date.now() - Number(ts)); if (age>5*60*1000) return false;
  const mac = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET||"").update(ts+"."+raw).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(sig));
}

export async function POST(req:Request){
  const raw = await req.text(); 
  const sig = req.headers.get("x-signature")||""; 
  const ts = req.headers.get("x-timestamp")||"0";
  if (!verify(sig, ts, raw)) return NextResponse.json({ok:false}, {status:401});

  const body = JSON.parse(raw); // { carrier, trackNo, event:{ ts, status } }
  const snap = await getDocs(query(collection(db,"shipments"), where("trackNo","==", body.trackNo)));
  if (!snap.size) return NextResponse.json({ok:false});
  const sref = doc(db,"shipments", snap.docs[0].id);
  const cur:any = snap.docs[0].data();
  const track = Array.isArray(cur.track)? cur.track : [];
  track.push(body.event);
  await updateDoc(sref, { track, status: body.event.status });
  return NextResponse.json({ ok:true });
}
