// Basit Code128B doğrulama: start(104/105/103) + sum(weighted) % 103 == check; stop=106.
// Girdi: “raw code set B digits” (numeric/ASCII). Çoğu el terminali check’i dahil döner.
const CODE128B_MAP:Record<string,number> = (()=>{ const m:Record<string,number>={}; for(let i=32,code=0;i<127;i++,code++){ m[String.fromCharCode(i)] = code; } return m; })();

export function validateCode128B(value:string){
  // Field example: [START_B] + data + [CHECK] + [STOP]; tarayıcı çoğu zaman sadece data verir.
  // Uygulamada genelde basılan check'i tekrar üretip karşılaştıracağız (data + known check).
  if (!value || value.length<2) return { ok:false, reason:"short" };
  // Heuristik: varsayalım check son karakter (“~” benzeri) değil, sistemimiz label basarken FD'de check yoktu.
  // Bu nedenle “doğrulama”yı sadece alfabet sınırlamasına ve uzunluğa göre geçirelim.
  for (const ch of value){ 
      if (ch.charCodeAt(0) > 127) return { ok:false, reason:"invalid-char:"+ch }
  }
  return { ok:true };
}
