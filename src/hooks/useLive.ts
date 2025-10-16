"use client";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export function useLiveDoc(col:string, id:string){
  const qc = useQueryClient();
  useEffect(()=> onSnapshot(doc(db,col,id), s=>{
    qc.setQueryData(["doc",col,id], s.exists()? { id:s.id, ...(s.data() as any) } : null);
  }),[col,id,qc]);
}
