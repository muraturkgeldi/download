"use client";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export type Enforce = {
  picking: { locFirst:boolean; requireSku:boolean };
  putaway: { requireFrom:boolean; requireTo:boolean; requireSku:boolean };
  checklist?: Record<string, boolean>;
};
export type OrgSettings = {
  enforce: Enforce;
  checklists?: Record<string, string[]>;
  count: { requireSession?: boolean };
};

const DEF: OrgSettings = {
  enforce: {
    picking: { locFirst:true, requireSku:true },
    putaway: { requireFrom:true, requireTo:true, requireSku:true },
  },
  count: { requireSession:false },
};

export function useOrgSettings(id="main"){
  const [cfg,setCfg]=useState<OrgSettings>(DEF);
  useEffect(()=> onSnapshot(doc(db,"org_settings", id), s=>{
    if (s.exists()) setCfg({ ...DEF, ...(s.data() as any) });
  }),[id]);
  return cfg;
}
