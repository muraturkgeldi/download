// Basit örnek: LOC-A01 → {aisle:A, rack:1} → (x,y)
// İleride gerçek koordinatları buraya doldurursun.
export function locToPoint(code?: string): {x:number,y:number} | null {
  if (!code) return null;
  const m = String(code).toUpperCase().match(/([A-Z]+)-?(\d+)/); // "A-01", "A01"
  if (!m) return null;
  const aisle = m[1].charCodeAt(0) - 64; // A=1
  const rack  = parseInt(m[2], 10);
  return { x: aisle, y: rack };
}
