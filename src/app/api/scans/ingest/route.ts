import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

export async function POST(req:Request){
  try {
    const j = await req.json(); // { type, value, ctx }
    // You can process the scan here, e.g., log it or link it to a WO/receiving flow
    await addDoc(collection(db, "incoming_scans"), {
        ...j,
        receivedAt: serverTimestamp(),
    });
    return NextResponse.json({ ok:true });
  } catch (e: any) {
    console.error("Ingest failed:", e);
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
