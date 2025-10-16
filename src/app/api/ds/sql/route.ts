import { NextResponse } from "next/server";
import { cachedFetch } from "@/lib/datasource/cache";

// import { Pool } from "@neondatabase/serverless"; // veya pg
// const pool = new Pool({ connectionString: process.env.PG_URL! });

export async function POST(req:Request){
  const { query, params } = await req.json();
  // KORUMA: sadece allowlist edilmiş SELECT’lere izin ver
  if (!/^\s*select\s+/i.test(query)) return NextResponse.json({ ok:false, error:"only-select" },{status:400});
  
  const key = JSON.stringify({ query, params });
  const rows = await cachedFetch(key, 30_000, async ()=> {
    // const { rows } = await pool.query(query, Object.values(params||{}));
    // return rows;
    return []; // Placeholder for actual DB call
  });
  
  return NextResponse.json({ ok:true, rows });
}
