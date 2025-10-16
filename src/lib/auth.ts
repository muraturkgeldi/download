"use client";
import { useAppStore } from "@/hooks/useAppStore";

export function useSessionLite() {
  const s = useAppStore((z) => z.session);
  const user = useAppStore((s) => s.session);
  
  return { 
    uid: s?.uid as string | undefined, 
    displayName: user?.email as string | undefined, // displayName is not in session state, using email as placeholder
    role: s?.role as string | undefined 
  };
}
