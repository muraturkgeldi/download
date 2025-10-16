"use client";
import { useQuery } from "@tanstack/react-query";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export function useDocQ(col:string, id:string){
  return useQuery({
    queryKey: ["doc",col,id],
    queryFn: async ()=> {
      const s = await getDoc(doc(db,col,id));
      return s.exists()? { id:s.id, ...(s.data() as any) } : null;
    }
  });
}
