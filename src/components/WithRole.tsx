"use client";
import { useUser } from "@/components/AuthProvider";

export default function WithRole({ allow, children }:{ allow: Array<"admin"|"supervisor"|"user"|"viewer">, children: React.ReactNode }){
  const { role, ready } = useUser();
  if (!ready) return null;
  return allow.includes((role||"user") as any) ? <>{children}</> : null;
}

    