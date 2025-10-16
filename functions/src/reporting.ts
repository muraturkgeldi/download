import * as admin from "firebase-admin";
import * as XLSX from "xlsx";
const storage = admin.storage();

export async function writeXlsxToGCS(filename: string, rows: any[], sheet="Report") {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheet);
  const buf = XLSX.write(wb, { type:"buffer", bookType:"xlsx" });
  const bucket = storage.bucket(process.env.REPORT_BUCKET || admin.app().options.storageBucket!);
  const file = bucket.file(`reports/${filename}`);
  await file.save(buf, { metadata:{ contentType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }});
  await file.makePublic(); // istersen URL üret
  return `https://storage.googleapis.com/${bucket.name}/reports/${filename}`;
}

export async function writeCsvToGCS(filename: string, rows: any[]) {
  if (!rows.length) rows=[{}];
  const header = Object.keys(rows[0]);
  const csv = [header.join(","), ...rows.map(r => header.map(h=>JSON.stringify(r[h]??"")).join(","))].join("\n");
  const bucket = storage.bucket(process.env.REPORT_BUCKET || admin.app().options.storageBucket!);
  const file = bucket.file(`reports/${filename}`);
  await file.save(Buffer.from(csv), { metadata:{ contentType:"text/csv" }});
  await file.makePublic();
  return `https://storage.googleapis.com/${bucket.name}/reports/${filename}`;
}
