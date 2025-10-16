import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
const db = admin.firestore();

/** Her Aralık 1’de, gelecek yılın tatillerini üret. */
export const materializeNextYearHolidays = functions.pubsub
  .schedule("0 3 1 12 *") // 1 Aralık 03:00
  .timeZone("Europe/Istanbul")
  .onRun(async ()=>{
    const nextYear = new Date().getFullYear() + 1;
    const rules = await db.collection("holiday_rules").get();

    const batch = db.batch();
    for (const r of rules.docs){
      const hr:any = r.data();
      // 1) Tek seferlik range
      if (hr.range){
        const { start, end } = hr.range; // YYYY-MM-DD
        const y = start.slice(0,4);
        if (Number(y) !== nextYear) continue;
        let d = new Date(start+"T00:00:00Z");
        const e = new Date(end+"T00:00:00Z");
        while (d <= e){
          const key = d.toISOString().slice(0,10);
          batch.set(db.collection(`holidays/${nextYear}`).doc(key),
            { date:key, name:hr.name, type:hr.type, scope:hr.scope, siteIds:hr.siteIds||[] }, { merge:true });
          d = new Date(d.getTime() + 86400e3);
        }
        continue;
      }
      // 2) Basit RRULE: YEARLY BYMONTH + BYMONTHDAY
      if (hr.rrule){
        const parts = Object.fromEntries(String(hr.rrule).split(";").map((p:string)=>p.split("=")));
        if (parts["FREQ"]!=="YEARLY") continue;
        const m = (parts["BYMONTH"]||"").split(",").map(Number);
        const md = (parts["BYMONTHDAY"]||"").split(",").map(Number);
        for (const mm of m){
          for (const dd of md){
            const key = `${nextYear}-${String(mm).padStart(2,"0")}-${String(dd).padStart(2,"0")}`;
            batch.set(db.collection(`holidays/${nextYear}`).doc(key),
              { date:key, name:hr.name, type:hr.type, scope:hr.scope, siteIds:hr.siteIds||[] }, { merge:true });
          }
        }
      }
    }
    await batch.commit();
    console.log(`Holidays materialized for ${nextYear}`);
    return null;
  });
