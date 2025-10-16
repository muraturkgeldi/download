"use client";
import { useUser } from "@/components/AuthProvider";
import { useEffect, useState } from "react";
import { hasPerm } from "@/lib/perm";

export function IfPerm({need, children}:{need:string; children:any}){
  const u = useUser(); const [ok,setOk]=useState(false);
  useEffect(()=>{ if(!u) return; hasPerm(u.role||"user", need).then(setOk); },[u,need]);
  return ok? children : null;
}
