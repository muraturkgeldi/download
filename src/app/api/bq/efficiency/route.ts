import { NextResponse } from "next/server";
import { BigQuery } from "@google-cloud/bigquery";

export async function GET(){
  const bq = new BigQuery();
  // IMPORTANT: Replace `project.wms_rt.telemetry` and `project.wms_rt.dispatch` with your actual project ID and dataset.
  const [rows] = await bq.query(`
    DECLARE since TIMESTAMP DEFAULT TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 24 HOUR);

    WITH tel AS (
      SELECT forkId, x, y, TIMESTAMP(ts) ts
      FROM \`desktopsimulation-d8629.wms_rt.telemetry\`
      WHERE TIMESTAMP(ts) >= since
      QUALIFY ROW_NUMBER() OVER (PARTITION BY forkId, ts ORDER BY ts) = 1
      ORDER BY forkId, ts
    ),
    dif AS (
      SELECT forkId,
             LAG(x) OVER (PARTITION BY forkId ORDER BY ts) AS px,
             LAG(y) OVER (PARTITION BY forkId ORDER BY ts) AS py,
             x, y, ts
      FROM tel
    ),
    seg AS (
      SELECT forkId,
             SAFE.SQRT(POW(x-px,2)+POW(y-py,2)) AS dist,
             ts
      FROM dif
      WHERE px IS NOT NULL
    ),
    -- görev pencereleri: assigned->done arası "yük taşıma"
    disp AS (
      SELECT taskId, forklift AS forkId, TIMESTAMP(assignedAt) s, TIMESTAMP(COALESCE(doneAt, assignedAt)) e
      FROM \`desktopsimulation-d8629.wms_rt.dispatch\` WHERE TIMESTAMP(assignedAt) >= since
    ),
    seg_tag AS (
      SELECT s.forkId, s.dist,
             IF(EXISTS(SELECT 1 FROM disp d
                        WHERE d.forkId=s.forkId AND s.ts BETWEEN d.s AND d.e),
                0, 1) AS is_idle   -- idle=1 → boş dolaşma
      FROM seg s
    )
    SELECT forkId,
           SUM(dist) AS total_dist,
           SUM(IF(is_idle=1, dist, 0)) AS idle_dist,
           SAFE_DIVIDE(SUM(IF(is_idle=1, dist, 0)), NULLIF(SUM(dist),0)) AS idle_ratio
    FROM seg_tag
    GROUP BY forkId
  `);
  return NextResponse.json({ ok:true, rows });
}
