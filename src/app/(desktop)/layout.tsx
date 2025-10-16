
"use client";
import WindowManager from "@/components/desktop/WindowManager";
import SignOutButton from "@/components/SignOutButton";
import GlobalSearch from "@/components/GlobalSearch";
import PrinterBadge from "@/components/PrinterBadge";
import PresenceIndicator from "@/components/realtime/PresenceIndicator";
import { useEffect, useState } from "react";
import { onAuthStateChanged, getAuth } from "firebase/auth";
import { useRouter } from "next/navigation";
import { app } from "@/lib/firebase/config";
import { Loader2 } from "lucide-react";
import Dock from "@/components/desktop/Dock";
import I18nProvider from "@/components/I18n";


export default function DesktopLayout({ children }: { children: React.ReactNode }) {
  const [ready,setReady]=useState(false); 
  const r=useRouter();
  
  useEffect(()=> {
      const auth = getAuth(app);
      return onAuthStateChanged(auth, u=>{ 
          if(!u) r.replace("/login"); 
          else setReady(true); 
      })
  },[r]);

  if(!ready) return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
    </div>
  );

  return (
    <I18nProvider initialLang={"tr"}>
      <div className="min-h-screen bg-[#0e1117] text-[#e5e7eb] overflow-hidden">
        <header className="h-12 px-4 border-b border-white/10 bg-white/5 flex items-center justify-between relative z-[10000]">
          <div className="font-semibold flex items-center gap-2">
            WMS • Desktop
            <PrinterBadge />
          </div>
          <div className="flex items-center gap-4">
            <GlobalSearch />
            <PresenceIndicator />
          </div>
          <SignOutButton />
        </header>
        <main className="relative w-full h-[calc(100vh-3rem)]">
          {children}
          <WindowManager />
          <Dock />
        </main>
      </div>
    </I18nProvider>
  );
}
