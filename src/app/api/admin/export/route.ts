import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs } from "firebase/firestore";

async function exportCol(name:string){
  const s=await getDocs(collection(db,name));
  return s.docs.map(d=>({ id:d.id, ...(d.data() as any)}));
}

export async function GET(req:Request){
  const { searchParams } = new URL(req.url);
  const col = searchParams.get("col") || "products"; // products | loc_index | users
  const fmt = searchParams.get("fmt") || "csv";      // csv | json
  const rows = await exportCol(col);
  if (fmt==="json") return NextResponse.json({ ok:true, col, rows });

  const keys = Array.from(new Set(rows.flatMap(r=>Object.keys(r))));
  const head = "id,"+keys.filter(k=>k!=="id").join(",")+"\n";
  const body = rows.map(r=> [r.id, ...keys.filter(k=>k!=="id").map(k=> JSON.stringify(r[k]??""))].join(",")).join("\n");
  return new NextResponse(head+body, { headers:{ "content-type":"text/csv", "content-disposition":`attachment; filename=${col}.csv` }});
}
