// Basit normalleştir + doğal sıralama (A1 < A2 < A10)
export function normalizeLoc(code?: string) {
  return (code || "").trim().toUpperCase();
}
export function natKey(s: string) {
  return s.split(/(\d+)/).map(k => (/\d+/.test(k) ? String(k).padStart(6,"0") : k)).join("");
}
export function compareLoc(a?: string, b?: string) {
  const A = natKey(normalizeLoc(a));
  const B = natKey(normalizeLoc(b));
  return A.localeCompare(B);
}
