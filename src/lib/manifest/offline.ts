"use client";
import { enqueue } from "@/lib/offlineQueue";

export async function queueManifest(manifestId:string, carrier:string, items:any[]){
  await enqueue("buildFinalizeManifest", { manifestId, carrier, items }, { dedupeKey:`manifest:${manifestId}` });
}
