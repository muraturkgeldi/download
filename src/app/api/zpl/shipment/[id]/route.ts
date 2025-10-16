import { NextResponse } from "next/server";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { zplShipment } from "@/lib/labels";

export async function GET(_:Request,{params}:{params:{id:string}}){
  const id = params.id;
  const ship = await getDoc(doc(db,"shipments", id));
  if (!ship.exists()) return new NextResponse("Not found",{status:404});
  const ls = await getDocs(query(collection(db,"shipment_lines"), where("shipmentId","==", id)));
  const lines = ls.docs.map(d=>d.data() as any).map(l=>({ sku:l.sku, qty:l.qty, from:l.from, to:l.to }));
  const zpl = zplShipment(id, lines);
  return new NextResponse(zpl, { status:200, headers:{ "Content-Type":"text/plain; charset=utf-8" }});
}
