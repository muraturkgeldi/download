import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

export async function POST(req:Request){
  const { carrier="ups", fromPostal, toPostal, weight } = await req.json();
  const cfg = (await getDoc(doc(db,"org_settings","main"))).data() as any;
  const c = cfg.carrier?.[carrier]; if (!c) return NextResponse.json({ok:false,error:"cfg"}, {status:400});
  // Not: Gerçek taşıyıcıya POST (sandbox) – burada mock:
  const price = Math.max(30, 7 + 0.5*Number(weight||1));
  const etaDays = (fromPostal===toPostal)? 1 : 2;
  return NextResponse.json({ ok:true, carrier, price, currency:"TRY", etaDays });
}
