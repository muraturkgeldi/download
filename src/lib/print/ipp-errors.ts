export function explainIpp(code?: number, statusText?: string){
  const map: Record<number,string> = {
    0x0000: "Başarılı",
    0x0400: "İstem dışı istemci hatası",
    0x0401: "Kötü istek (attributes)",
    0x0406: "Desteklenmeyen öznitelik/değer",
    0x0500: "Sunucu hatası",
    0x0501: "İş kuyrukta değil",
  };
  const msg = (code!==undefined && map[code]) || statusText || "Bilinmeyen IPP hatası";
  return `IPP ${code!==undefined ? "0x"+code.toString(16) : ""} ${msg}`.trim();
}
