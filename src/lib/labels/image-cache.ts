import { PDFDocument } from "pdf-lib";

type Key = string; // base64 hash, url, içerik-hash
const hard = new Map<Key, any>();
const weak = new WeakMap<PDFDocument, Set<Key>>();

export async function embedCached(pdf:PDFDocument, key:Key, loader:()=>Promise<Uint8Array>) {
  if (!weak.has(pdf)) weak.set(pdf, new Set());
  const used = weak.get(pdf)!;

  if (hard.has(key)) { used.add(key); return hard.get(key); }

  const bytes = await loader();
  const isJpg = key.endsWith(".jpg") || (typeof atob !== 'undefined' && atob(key.substring(0, 32)).includes("JFIF"));
  const img = isJpg ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
  hard.set(key, img); used.add(key);
  return img;
}

export function gcImages(pdf:PDFDocument){
  const used = weak.get(pdf); if (!used) return;
  for (const [k] of hard) if (!used.has(k)) hard.delete(k);
  used.clear();
}
