import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";

export async function confirmReceiving(receivingId: string) {
  const call = httpsCallable(getFunctions(app), "confirmReceiving");
  return await call({ receivingId });
}
