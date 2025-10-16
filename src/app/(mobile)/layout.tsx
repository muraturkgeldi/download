"use client";

import SignOutButton from "@/components/SignOutButton";
import MobileDesktopSwitch from "@/components/MobileDesktopSwitch";
import { useLiveCounts } from "@/hooks/useLiveCounts";
import OfflineBadge from "@/components/OfflineBadge";
import NavMobile from "@/components/NavMobile";
import Link from "next/link";

export default function MobileLayout({ children }: { children: React.ReactNode }){
  const { myTasks, pendingTasks } = useLiveCounts();
  return (
    <div className="min-h-[100dvh] bg-[#0e1117] text-[#e5e7eb]">
      {/* Üst bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/10">
        <div className="font-semibold flex items-center gap-2">
          <Link href="/m/home">WMS • Mobil</Link>
          <span className="text-xs px-2 py-0.5 rounded bg-white/10">
            Görev:{myTasks}/{pendingTasks}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <OfflineBadge />
          <MobileDesktopSwitch />
          <SignOutButton />
        </div>
      </header>

      <main className="p-4">{children}</main>

      <NavMobile />
      <div className="h-16" />
    </div>
  );
}
