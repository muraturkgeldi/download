import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts } from "pdf-lib";

async function mkQuickStart(){
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  const add = (title:string, lines:string[])=>{
    const page = pdf.addPage([595,842]);
    const draw = (t:string,x:number,y:number,s=12)=> page.drawText(t,{ x, y, size:s, font });
    let y=800;
    draw(title, 40, y, 18); y-=28;
    for(const ln of lines){ draw("• " + ln, 50, y, 12); y-=18; if (y<60){ y=800; } }
  };

  add("Mobil — RCV / Putaway / Pick", [
    "RCV: Barkodu tara → miktarı gir → Kaydet (offline kuyruğu destekler).",
    "Putaway: LOC→SKU okut → Tamamla.",
    "Pick: Rota optimizasyon sırası ile ilerle → Tamamla."
  ]);

  add("Sevkiyat — INTERNAL / CONTAINER / COURIER", [
    "INTERNAL: Etiket otomatik (Fatura/ID + Alıcı + SKU x Qty + QR + Parça).",
    "CONTAINER: Parsiyel/FCL + Container/Seal → Load List PDF bas.",
    "COURIER: Kargo kendi barkodu; büyük font ad + 1/N etiketi bas, Courier Notice PDF."
  ]);

  add("EOD & CC", [
    "CC: Çift sayım + tolerans + çift onay + (opsiyon) mühür.",
    "EOD: Lead + Manager onayı → EOD Kapat. EOD kapalıyken manifest/etiket engelli."
  ]);

  add("Yazıcı & Yardım", [
    "Argox dili Ayarlar→Yazıcılar: PPLB/PPLA/TSPL.",
    "HP: IPP A4 — PDF tabanlı.",
    "Yardım menüsünden sayfa turlarını yeniden başlat."
  ]);

  const bytes = await pdf.save();
  return Buffer.from(bytes).toString("base64");
}

export async function GET(){
  const base64 = await mkQuickStart();
  return NextResponse.json({ ok:true, base64 });
}

export async function POST(req:Request){
  const { hpProfile } = await req.json();
  const base64 = await mkQuickStart();
  // HP’ye gönder
  const r = await fetch((process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000') + "/api/print/queue", {
    method:"POST",
    body: JSON.stringify({ lang:"PDF", payload: base64, profile: hpProfile || { url:"http://10.0.0.50:631/ipp/print" } })
  });
  return NextResponse.json(await r.json(), { status: r.status });
}
