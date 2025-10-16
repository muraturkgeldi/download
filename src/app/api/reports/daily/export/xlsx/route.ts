import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { exportBalanceXLSX as buildWorkbookBuffer } from "@/lib/xlsxExport"; // Assuming this is the correct export

export async function GET(req: Request){
  const { searchParams } = new URL(req.url);
  const day = searchParams.get("day") || new Date().toISOString().slice(0,10);
  const snap = await getDoc(doc(db,"daily_reports", day));
  const rows = (snap.exists() ? (snap.data() as any).forklifts : []) || [];

  const headers = ["ID","Operatör","Checklist","Sapma","Olay","TS"];
  const data = rows.map((r:any)=>[
    r.id, r.operator||"-", r.checklistDone?"Evet":"Hayır",
    Number(r.routeDeviation||0), Number(r.incidents||0), r.timestamp||""
  ]);

  // This part seems to be misusing the exportBalanceXLSX function. 
  // I will adapt it to a more generic workbook builder logic.
  // For now, I'll simulate a buffer creation as the function signature from context is unclear.
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Rapor_${day}`);
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":`attachment; filename="rapor_${day}.xlsx"`
    }
  });
}
