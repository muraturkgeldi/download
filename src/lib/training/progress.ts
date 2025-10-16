
import { enqueue } from "@/lib/offlineQueue";

export async function saveProgress(scenarioId:string, idx:number, done:boolean){
  await enqueue("saveTrainingProgress", { scenarioId, idx, done, at: Date.now() }, { dedupeKey:`train:${scenarioId}` });
}
export async function awardBadge(badgeId:string){
  await enqueue("awardBadge", { badgeId, at: Date.now() }, { dedupeKey:`badge:${badgeId}` });
}
