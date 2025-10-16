"use client";
import { useDocQ } from "@/hooks/useDocQ";
import { useLiveDoc } from "@/hooks/useLive";
export function useFlags(){
  const { data } = useDocQ("org_settings","main"); useLiveDoc("org_settings","main");
  return (data?.flags||{}) as Record<string, boolean>;
}
