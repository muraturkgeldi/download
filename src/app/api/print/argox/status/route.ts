import { NextResponse } from "next/server";
import { argoxHS, parseHS } from "@/lib/print/argox-status";

export async function POST(){
  try {
    const raw = await argoxHS("10.0.0.41", 9100);
    return NextResponse.json({ ok:true, ...parseHS(raw) });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
