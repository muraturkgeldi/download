
"use client";
import { enqueue, flush } from "@/lib/offlineQueue";

export async function sendTaskAck(taskId:string, forkId:string){
  await enqueue("taskAck", { taskId, forkId });
}

// background flush (online olunca)
if (typeof window !== "undefined") {
    window.addEventListener("online", ()=> flush());
}
