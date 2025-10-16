import { NextResponse } from "next/server";

// Eğer bir PDF kütüphanesi kullanmıyorsan, şimdi demo: payload zaten base64 PDF
export async function POST(req:Request){
  const { base64pdf, hpProfile } = await req.json();
  if (!base64pdf) return NextResponse.json({ ok:false, error:"no-pdf" }, { status:400 });
  
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  const r = await fetch(`${baseUrl}/api/print/queue`, {
    method:"POST",
    body: JSON.stringify({ lang: "PDF", payload: base64pdf, profile: hpProfile })
  });
  return NextResponse.json(await r.json(), { status: r.status });
}
