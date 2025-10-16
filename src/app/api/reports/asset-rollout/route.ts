import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, orderBy } from "firebase/firestore";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const asset = searchParams.get("asset");
  const variant = searchParams.get("variant");
  const profile = searchParams.get("profile");

  try {
    let rows = (await getDocs(query(collection(db,"agg_asset_rollout"), orderBy("day","asc"))))
              .docs.map(d=>({ id:d.id, ...(d.data() as any) }));

    rows = rows.filter(
      (r) =>
        (!asset || r.asset === asset) &&
        (!variant || r.variant === variant) &&
        (!profile || r.profile === profile)
    );

    return NextResponse.json({ ok: true, rows });
  } catch (e: any) {
    console.error("Failed to fetch asset rollout report", e);
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
