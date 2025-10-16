import { updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { enqueue } from "@/lib/offlineQueue";
import { logEvent } from "./logger";

export async function safeUpdate(col: string, id: string, data: any) {
  try {
    await updateDoc(doc(db, col, id), data);
  } catch {
    enqueue({ id: `upd-${col}-${id}-${Date.now()}`, type: "docUpdate", payload: { col, id, data } });
  }
}

// Durum geçişlerinde otomatik zaman damgası ve SLA
export async function updateTaskStatus(col: "picking_tasks"|"putaway_tasks", id: string, prev: any, nextStatus: "pending"|"in_progress"|"done", extra: any = {}) {
  const patch: any = { status: nextStatus, ...extra };
  const now = new Date().toISOString();

  if (nextStatus === "in_progress" && !prev.startedAt) patch.startedAt = now;
  if (nextStatus === "done") {
    patch.completedAt = now;
    if (prev.startedAt) {
      const d = Math.max(0, (new Date(now).getTime() - new Date(prev.startedAt).getTime()) / 1000);
      patch.durationSec = Math.round(d);
      const slaSec = Number(prev.slaSec || extra.slaSec || 900); // default 15 dk
      patch.slaSec = slaSec;
      patch.slaBreached = d > slaSec;
    }
  }

  await safeUpdate(col, id, patch);

  // log
  await logEvent({
    level: "info",
    action: `${col}.${nextStatus}`,
    data: { id, ...patch }
  });
}
