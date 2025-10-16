import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where } from "firebase/firestore";

export async function GET(_:Request, { params }:{ params:{ id:string } }){
  const id = params.id;
  const q = query(collection(db,"shipments"), where("manifestId","==", id));
  const s = await getDocs(q);
  const rows = s.docs.map(d=> ({ id:d.id, ...(d.data() as any)}));
  const header = ["shipmentId","carrier","consignee","pieces","weight","createdAt"];
  const body = rows.map(r=> [
    r.id, r.carrier||"", r.consignee||"", r.pieces||0, r.weight||0, (r.createdAt?.toDate?.()?.toISOString?.()||"")
  ].map(x=> `"${String(x).replace(/"/g,'""')}"`).join(",")).join("\n");
  const csv = header.join(",") + "\n" + body + "\n";
  return new NextResponse(csv, {
    headers: { "Content-Type":"text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="manifest_${id}.csv"` }
  });
}
