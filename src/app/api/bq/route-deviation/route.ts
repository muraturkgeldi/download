
import { NextResponse } from "next/server";
import { BigQuery } from "@google-cloud/bigquery";

// plan table: dispatch_plan(taskId, polyline) / actual: telemetry(forkId, x,y,ts)
export async function GET(req:Request){
  const taskId = new URL(req.url).searchParams.get("taskId");
  if(!taskId) return NextResponse.json({ok:false,msg:"taskId"}, {status:400});
  const bq = new BigQuery();

  // Polyline’ı çöz (SQL içinde ya da backend’de). Burada backend’de çözdüğümüzü varsayalım:
  const [plan] = await bq.query(`
    SELECT polyline FROM \`desktopsimulation-d8629.wms_rt.dispatch_plan\` WHERE taskId=@taskId LIMIT 1`,
    { params:{ taskId } } as any
  ).catch(() => [[]]);
  
  if(!plan.length) return NextResponse.json({ok:false,msg:"no plan"}, {status:404});

  // Actual noktaları çek
  const [pts] = await bq.query(`
    SELECT x AS lat, y AS lng, TIMESTAMP(ts) ts
    FROM \`desktopsimulation-d8629.wms_rt.telemetry\` WHERE taskId=@taskId ORDER BY ts`,
    { params:{ taskId } } as any
  ).catch(() => [[]]);

  // Basit hesap (backend): decode polyline -> segment list -> her nokta için en yakın mesafe -> ortalama / plan uzunluğu
  // (Uygulamada: decode + geometry util; burada yalın çıktı verelim)
  return NextResponse.json({ ok:true, taskId, deviationRatio: 0.07 }); // %7 örnek
}
