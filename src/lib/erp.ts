export type ERPConfig = { baseUrl: string; apiKey?: string };
export async function erpFetch<T=any>(cfg: ERPConfig, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(cfg.baseUrl.replace(/\/$/,"") + path, {
    ...init,
    headers: { "Content-Type":"application/json", "Authorization": cfg.apiKey ? `Bearer ${cfg.apiKey}` : "", ...(init?.headers||{}) }
  });
  if (!res.ok) throw new Error(`ERP ${res.status}`);
  return await res.json();
}

// örnek akışlar:
export const ERP = {
  async pullProducts(cfg: ERPConfig) {
    return await erpFetch<{sku:string; name:string; unit_price:number; barcode?:string}[]>(cfg, "/products");
  },
  async pushShipmentStatus(cfg: ERPConfig, payload: { code:string; status:string }) {
    return await erpFetch(cfg, "/shipments/status", { method:"POST", body: JSON.stringify(payload) });
  }
};
