import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config"; 
import { doc, setDoc } from "firebase/firestore";
import { signBundle } from "@/lib/bundle/sign";

export async function POST(req:Request){
  const j = await req.json();
  if (j.schema!=="wms-label-bundle@1")
    return NextResponse.json({ ok:false, error:"schema-mismatch" },{status:400});

  // signature'ı payload'dan çıkarıp kalanla imza hesapla
  const { signature, ...payload } = j;
  const expectedSig = signBundle(payload);

  if (expectedSig!==signature)
    return NextResponse.json({ ok:false, error:"signature-invalid" },{status:400});
  
  const { template, assets } = payload;
  if (!template) return NextResponse.json({ ok:false, error:"template required" }, { status:400 });

  // assets’i yaz
  for (const a of (assets||[])){
    const name = a.name; const id = name;
    await setDoc(doc(db,"label_assets", id), a, { merge:true });
  }
  // şablonu yaz
  await setDoc(doc(db,"label_templates", template.id||template.name), template, { merge:true });
  
  return NextResponse.json({ ok:true, importedAssets: (assets||[]).length });
}
