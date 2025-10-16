import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

export async function GET(req: Request){
  const { searchParams } = new URL(req.url);
  const day = searchParams.get("day") || new Date().toISOString().slice(0,10);
  const snap = await getDoc(doc(db,"daily_reports", day));
  const rows = (snap.exists() ? (snap.data() as any).forklifts : []) || [];

  const head = "id,operator,checklist,routeDeviation,incidents,timestamp";
  const body = rows.map((r:any)=>[
    r.id, JSON.stringify(r.operator||"-"),
    r.checklistDone?"Evet":"Hayır",
    Number(r.routeDeviation||0),
    Number(r.incidents||0),
    r.timestamp||""
  ].join(",")).join("\n");

  return new NextResponse([head,body].join("\n"), {
    status: 200,
    headers: {
      "Content-Type":"text/csv; charset=utf-8",
      "Content-Disposition":`attachment; filename="rapor_${day}.csv"`
    }
  });
}
