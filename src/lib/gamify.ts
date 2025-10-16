
"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./firebase/config";

export async function stepOk(){ 
    try {
        await httpsCallable(getFunctions(app),"addPoints")({ delta:10, reason:"step_ok" }); 
    } catch (e) {
        console.error("Failed to add points for step", e);
    }
}
export async function trainDone(){ 
    try {
        await httpsCallable(getFunctions(app),"addPoints")({ delta:0, reason:"train_done" }); 
    } catch(e) {
        console.error("Failed to add points for training completion", e);
    }
}
