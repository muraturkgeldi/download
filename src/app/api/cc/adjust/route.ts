import { NextResponse } from "next/server";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export async function POST(req:Request){
  const { discrepancyId } = await req.json();
  const call = httpsCallable(getFunctions(app),"ccAutoAdjust");
  const r:any = await call({ discrepancyId });
  return NextResponse.json(r.data);
}
