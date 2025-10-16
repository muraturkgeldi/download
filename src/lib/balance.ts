import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";
export async function rebuildBalances(){
  const call = httpsCallable(getFunctions(app), "rebuildBalances");
  return await call({});
}
