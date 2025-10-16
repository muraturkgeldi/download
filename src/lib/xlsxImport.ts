import * as XLSX from "xlsx";
import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export async function importProductsXLSX(file: File) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<any>(ws, { defval: "" });

  for (const r of rows) {
    const sku = r.SKU || r.sku;
    if (!sku) continue;
    const docData = {
      sku,
      name: r.Name || r.name || "",
      barcodes: String(r.Barcodes || r.barcodes || "").split(/[,\s]+/).filter(Boolean),
    };
    await addDoc(collection(db,"products"), docData);
  }
}
