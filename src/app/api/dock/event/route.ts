import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";

export async function POST(req:Request){
  const { id, event } = await req.json(); // event: arrived|departed|cancel
  if (!id || !event) return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });

  const r = await getDoc(doc(db,"appointments", id));
  if (!r.exists()) return NextResponse.json({ok:false, error:"not_found"}, {status:404});

  const a:any = r.data();
  const now = new Date();
  let status = a.status;

  if (event==="arrived") status = "arrived";
  if (event==="departed") status = "done";
  if (event==="cancel") status = "canceled";

  // geç kalma kontrolü
  const late = event==="arrived" && (now.getTime() - new Date(a.from).getTime()) > (a.lateTolMins||20)*60000;

  await updateDoc(doc(db,"appointments", id), { status, lastEventAt: now.toISOString(), late: !!late });
  return NextResponse.json({ ok:true, status, late: !!late });
}
