"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export default function Providers({ children }:{children:any}){
  const [qc] = useState(()=> new QueryClient({ defaultOptions:{ queries:{ staleTime: 15_000, gcTime: 300_000 }}}));
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
