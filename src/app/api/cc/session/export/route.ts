import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where } from "firebase/firestore";

export async function GET(req:Request){
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ ok: false, error: "sessionId is required" }, { status: 400 });
  }

  const fmt = searchParams.get("fmt") || "csv";
  const s = await getDocs(query(collection(db,"cc_discrepancies"), where("sessionId","==", sessionId)));
  const rows = s.docs.map(d=>({ id:d.id, ...(d.data() as any)}));

  if (fmt==="json") return NextResponse.json({ ok:true, rows });

  const head="id,loc,sku,sysQty,countA,countB,diff,resolved\n";
  const body=rows.map(r=>`${r.id},${r.loc},${r.sku},${r.sysQty},${r.countA??""},${r.countB??""},${r.diff},${r.resolved}`).join("\n");
  return new NextResponse(head+body, { headers:{ "content-type":"text/csv", "content-disposition":`attachment; filename=cc_${sessionId}.csv` }});
}
