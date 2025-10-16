import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { loadABTemplate } from "@/lib/labels/loadTemplate";
import { resolveData } from "@/lib/labels/resolvers";
import { renderTemplate } from "@/lib/labels/render";
import { getArgoxProfile } from "@/lib/printProfile";

export async function POST(req:Request){
  const { palletId } = await req.json();
  const tpl = await loadABTemplate("pallet_master");
  if (!tpl) return NextResponse.json({ ok:false, error:"template-not-found" }, { status:404 });

  const auto = await resolveData(["pallet"], { palletId });
  const raw = renderTemplate(tpl.body, { ...auto, now: Date.now() });

  const profile = await getArgoxProfile();

  // HP’ye PDF veya Argox’a ham
  const r = await fetch(new URL("/api/print/queue", process.env.NEXT_PUBLIC_BASE_URL!), { method:"POST", body: JSON.stringify({ lang:profile.lang, payload: raw, profile: profile }) });
  const j = await r.json(); return NextResponse.json(j);
}
