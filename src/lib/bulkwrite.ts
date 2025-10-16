import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./firebase/config";

export async function bulkWriteClient(writes:any[]){
  const call = httpsCallable(getFunctions(app), "bulkWrite"); return await call({ writes });
}
