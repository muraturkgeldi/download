import * as XLSX from "xlsx";

export function exportBalanceXLSX(rows: Array<{sku:string; loc?:string|null; qty:number}>) {
  const ws = XLSX.utils.json_to_sheet(rows.map(r => ({ SKU:r.sku, Location:r.loc||"", Quantity:r.qty })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "StockBalance");
  const out = XLSX.write(wb, { type:"array", bookType:"xlsx" });
  const blob = new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `stock_balance_${new Date().toISOString().slice(0,10)}.xlsx`;
  a.click(); URL.revokeObjectURL(a.href);
}
