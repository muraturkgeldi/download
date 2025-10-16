import { NextResponse } from "next/server";
import { db } from "@/lib/firebase/config";
import { doc, setDoc } from "firebase/firestore";

type Row = { id?:string } & Record<string, any>;
const ALLOW = new Set(["products","loc_index","users"]);

export async function POST(req:Request){
  const { col, rows } = await req.json(); // rows: Row[]
  if (!ALLOW.has(col)) return NextResponse.json({ok:false, error:"col"}, {status:400});
  if (!Array.isArray(rows)) return NextResponse.json({ok:false, error:"rows"}, {status:400});

  let ok=0, fail=0; const errors:any[]=[];
  for (const r of rows){
    try{
      const id = (r.id||"").toString().trim();
      if (!id) throw new Error("missing id");
      const clean = { ...r }; delete clean.id; // id alanı doc id olacak
      // hafif alan doğrulaması (örnek: products)
      if (col==="products" && clean.sku && typeof clean.sku!=="string") throw new Error("sku must be string");
      await setDoc(doc(db,col,id), clean, { merge:true });
      ok++;
    }catch(e:any){ fail++; errors.push({ id:r?.id, err:String(e?.message||e) }); }
  }
  return NextResponse.json({ ok:true, stats:{ ok, fail }, errors });
}
