import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, setDoc } from "firebase/firestore";

export async function POST(req:Request){
  const body = await req.json();
  if(!Array.isArray(body)) return NextResponse.json({error:"array required"},{status:400});
  const ops = body.map(async (h:any)=>{
    const y = h.date.slice(0,4);
    await setDoc(doc(db, `holidays/${y}`, h.date), { scope:"org", ...h }, { merge:true });
  });
  await Promise.all(ops);
  return NextResponse.json({ok:true, count: body.length});
}
