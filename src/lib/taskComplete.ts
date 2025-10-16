import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export async function completePickingTaskServer(taskId: string, pickedQty: number) {
  const fns = getFunctions(app);
  const call = httpsCallable(fns, "completePickingTask");
  return await call({ taskId, pickedQty });
}
