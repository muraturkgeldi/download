import { NextResponse } from "next/server";
import crypto from "crypto";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function GET(){
  const rows:any[] = [];
  const snap = await getDocs(query(collection(db,"audit_log"), orderBy("ts","asc")));
  snap.forEach(d=> rows.push({ id:d.id, ...(d.data() as any) }));

  const json = JSON.stringify(rows);
  const secret = process.env.AUDIT_SECRET || "change-me";
  const sig = crypto.createHmac("sha256", secret).update(json).digest("hex");

  const body = JSON.stringify({ sig, rows });
  return new NextResponse(body, { status:200, headers:{ "Content-Type":"application/json", "Content-Disposition":`attachment; filename="audit_${Date.now()}.json"` }});
}
