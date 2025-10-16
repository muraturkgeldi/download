"use client";
export function mmToDots(mm: number, dpi: number) {
  return Math.round((mm / 25.4) * dpi);
}

export function scaleBarcode({
  dpi,
  maxWmm,
  dataLen,
}: {
  dpi: number;
  maxWmm: number;
  dataLen: number;
}) {
  const maxWdots = mmToDots(maxWmm, dpi);
  // Simple heuristic for CODE128, assuming ~11 modules/char + quiet zone
  const totalModules = dataLen * 11 + 40;
  const moduleDots = Math.floor(maxWdots / totalModules);
  return { moduleDots };
}
