// Basit TR kelime-sarma + tek kelime taşarsa yumuşak tireleme.
// "width" = px cinsinden sınır. "measure" = metni px ölçen fn.
export function wrapTr(
  text: string,
  width: number,
  lines: number,                // 0 = sınırsız
  leading: number,              // satır aralığı (px)
  measure: (s: string)=>number, // font.widthOfTextAtSize vs canvas
){
  const seg = new (Intl as any).Segmenter("tr", { granularity:"word" });
  const words = Array.from(seg.segment(text)).map((s: any)=>s.segment);
  const out: string[] = [];
  let cur = "";
  for (const w of words){
    const next = cur ? cur + w : w;
    if (measure(next) <= width){ cur = next; }
    else {
      if (!cur){ // tek kelime bile sığmıyor → hecele
        const hyph = hyphenateTr(w);
        let buf=""; for (const piece of hyph){
          const cand = buf ? buf + piece : piece;
          if (measure(cand + "­") <= width) buf = cand; // soft hyphen U+00AD
          else { out.push((buf||piece) + "­"); buf=""; }
        }
        if (buf) out.push(buf);
        cur=""; continue;
      }
      out.push(cur.trim()); cur = w.trim();
      if (lines && out.length >= lines) break;
    }
  }
  if (cur && (!lines || out.length < lines)) out.push(cur.trim());
  return { lines: out, leading };
}

// Çok kaba TR heceleme: ünlü/ünsüz gruplarına bakar
const V = "aeıioöuüAEIİOÖUÜ";
function hyphenateTr(word:string){
  const arr:string[]=[]; let buf="";
  for (let i=0;i<word.length;i++){
    const ch = word[i];
    buf += ch;
    const next = word[i+1]||"";
    const isV = V.includes(ch);
    const isNextV = V.includes(next);
    if (isV && !isNextV){ arr.push(buf); buf=""; }
  }
  if (buf) arr.push(buf);
  return arr.length? arr : [word];
}
