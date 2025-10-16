import { NextResponse } from "next/server";
import { BigQuery } from "@google-cloud/bigquery";

export async function GET(){
  const bq = new BigQuery();
  const [rows] = await bq.query(`
    DECLARE since TIMESTAMP DEFAULT TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 24 HOUR);
    WITH ordered AS (
      SELECT forkId, x, y, TIMESTAMP(ts) AS ts
      FROM \`desktopsimulation-d8629.wms_rt.telemetry\`
      WHERE TIMESTAMP(ts) >= since
      QUALIFY ROW_NUMBER() OVER (PARTITION BY forkId, ts ORDER BY ts) = 1
      ORDER BY forkId, ts
    ),
    diffs AS (
      SELECT forkId,
             ST_DISTANCE(ST_GEOGPOINT(LAG(x) OVER (PARTITION BY forkId ORDER BY ts), LAG(y) OVER (PARTITION BY forkId ORDER BY ts)),
                         ST_GEOGPOINT(x, y)) AS dist,
             TIMESTAMP_DIFF(ts, LAG(ts) OVER (PARTITION BY forkId ORDER BY ts), SECOND) AS dt
      FROM ordered
    )
    SELECT forkId,
           SUM(IFNULL(dist,0)) AS total_meters,
           AVG(IFNULL(dist,0)/NULLIF(dt,0)) AS avg_mps
    FROM diffs
    GROUP BY forkId
  `);
  return NextResponse.json({ ok:true, rows });
}
