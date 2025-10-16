"use client";
import { useState } from "react";

export type FlowState = "NEED_LOC" | "NEED_SKU" | "READY";
export function useScanFlow(){
  const [state,setState]=useState<FlowState>("NEED_LOC");
  const [loc,setLoc]=useState(""); const [sku,setSku]=useState("");

  function reset(){ setState("NEED_LOC"); setLoc(""); setSku(""); }

  function scanLoc(code:string){ if(state!=="NEED_LOC") return false; setLoc(code.trim().toUpperCase()); setState("NEED_SKU"); return true; }
  function scanSku(code:string){ if(state!=="NEED_SKU") return false; setSku(code.trim().toUpperCase()); setState("READY"); return true; }

  return { state, loc, sku, scanLoc, scanSku, reset };
}
