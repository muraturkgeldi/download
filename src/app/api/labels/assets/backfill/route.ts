import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { imageToGF } from "@/lib/zpl/gf";

export async function POST(){
  const s = await getDocs(collection(db,"label_assets"));
  let n=0;
  for (const d of s.docs){
    const a:any = d.data();
    if (!a.dataGf && a.dataPng){
      const buf = Buffer.from(String(a.dataPng).split(",")[1], "base64");
      const gf = await imageToGF(buf, { dither:true, threshold:170 });
      await updateDoc(doc(db,"label_assets", a.name), {
        dataGf: gf.zpl, gfWidth: gf.width, gfHeight: gf.height, gfRowBytes: gf.rowBytes, version: (a.version||0)+1, updatedAt: Date.now()
      });
      n++;
    }
  }
  return NextResponse.json({ ok:true, updated:n });
}
