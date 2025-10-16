import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";

export async function POST(req:Request){
  // body: { id, action } action: submit|approve|publish|reject
  const { id, action, user } = await req.json();
  const patch:any = {};
  if (action==="submit")   patch.status="review",  patch.reviewer=user||"";
  if (action==="approve")  patch.status="approved",patch.approvedBy=user||"", patch.approvedAt=serverTimestamp();
  if (action==="publish")  patch.status="published", patch.publishedAt=serverTimestamp(), patch.isDefault=true;
  if (action==="reject")   patch.status="draft";
  if (!patch.status) return NextResponse.json({ ok:false }, { status:400 });
  await updateDoc(doc(db,"label_templates", id), patch);
  return NextResponse.json({ ok:true });
}
