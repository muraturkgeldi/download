import { NextResponse } from "next/server";
import JSZip from "jszip";
import { db } from "@/lib/firebase/config";
import { collection, getDocs } from "firebase/firestore";

export async function GET(){
  const zip = new JSZip();

  // örnek raporlar
  const inv = await getDocs(collection(db,"stock_balance"));
  const invCsv = ["sku,loc,qty"].concat(
    inv.docs.map(d=>{ const r=d.data() as any; return `${r.sku},${r.loc},${r.qty||0}`; })
  ).join("\n");
  zip.file("inventory.csv", invCsv);

  const ledger = await getDocs(collection(db,"stock_ledger"));
  const ledJson = JSON.stringify(ledger.docs.map(d=>({id:d.id, ...(d.data() as any)})), null, 2);
  zip.file("ledger.json", ledJson);

  const content = await zip.generateAsync({ type:"uint8array" });
  return new NextResponse(Buffer.from(content), {
    headers:{
      "Content-Type":"application/zip",
      "Content-Disposition":"attachment; filename=reports.zip"
    }
  });
}
