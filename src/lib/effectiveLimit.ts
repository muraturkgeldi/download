
import { activeLimit as zoneBaseLimit, type Zone } from "@/lib/limitSchedule";
import { getActiveShift } from "@/lib/shifts";

export async function effectiveSpeedLimitKph(zone: Zone, now = new Date()): Promise<number | null> {
  const base = zoneBaseLimit(zone, now); // bölgenin kendi (vardiya/saat) limiti
  const shift = await getActiveShift(now);

  if (shift.inWork) return base; // mesai içi → normal limit

  // mesai dışı → politikaya göre karar
  if (shift.policy.offHoursMode === "skip") return null; // kontrol etme
  if (shift.policy.offHoursMode === "block") return 0; // operasyon yasak
  
  // low-enforce
  return Math.min(base, shift.policy.offHoursLimitKph ?? 3);
}

      