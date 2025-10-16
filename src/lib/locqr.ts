export function parseLocPayload(s: string): string | null {
  // "LOC:RAFA01" -> "RAFA01"
  const m = String(s).trim().match(/^LOC:(.+)$/i);
  return m ? m[1] : null;
}
