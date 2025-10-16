import { NextResponse } from "next/server";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { zplPackage } from "@/lib/labels";

export async function GET(_:Request,{params}:{params:{id:string}}){
  const id = params.id;
  const pkg = await getDoc(doc(db,"packages", id));
  if (!pkg.exists()) return new NextResponse("Not found",{status:404});
  const pdata: any = pkg.data();
  const ls = await getDocs(query(collection(db,"package_lines"), where("packageId","==", id)));
  const comps = ls.docs.map(d=>d.data() as any).map(l=>({ sku:l.sku, qty:l.qty }));
  const zpl = zplPackage(id, pdata.kitSku || "KIT", comps.reduce((a,c)=>a+c.qty,0), comps);
  return new NextResponse(zpl, { status:200, headers:{ "Content-Type":"text/plain; charset=utf-8" }});
}
