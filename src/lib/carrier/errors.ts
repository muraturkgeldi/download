export const carrierErrorMap:Record<string,string> = {
  "INVALID_BARCODE": "Barkod geçersiz. Lütfen yeniden yazdırın.",
  "NOT_FOUND": "Kayıt taşıyıcıda bulunamadı.",
  "RATE_LIMIT": "Taşıyıcı servisi yoğun. Birazdan tekrar deneyin.",
  "UNAUTHORIZED": "Taşıyıcı API anahtarı geçersiz/eksik.",
  "NETWORK": "Ağ bağlantısı yok ya da çok yavaş.",
  "TIMEOUT": "Taşıyıcı servisi yanıt vermedi (süre doldu)."
};
export function humanizeCarrierError(code?:string){
  return carrierErrorMap[code||""] || "Bilinmeyen taşıyıcı hatası.";
}
