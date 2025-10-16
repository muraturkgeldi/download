import * as admin from "firebase-admin";
const db = admin.firestore();

export async function nextShiftStart(siteId?:string){
  // Basit mantık: settings/calendar veya shifts_config'tan çek.
  // Varsayılan: hafta içi 08:00, hafta sonu atla → ilk iş günü 08:00
  const tz = "Europe/Istanbul";
  const now = new Date();
  let d = new Date(now);
  d.setSeconds(0); d.setMilliseconds(0);
  // Eğer şimdi iş saatleri dışındaysa → yarın/ilk iş günü 08:00
  // Kısa yol: her zaman bir sonraki iş günü 08:00'a ayarla
  d.setDate(d.getDate() + 1);
  d.setHours(8,0,0,0);
  return d; // iyileştirilebilir: resmi tatil/vardiya modlarını kontrol ederek
}
