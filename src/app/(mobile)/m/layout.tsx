"use client";

import SignOutButton from "@/components/SignOutButton";
import MobileDesktopSwitch from "@/components/MobileDesktopSwitch";
import { useLiveCounts } from "@/hooks/useLiveCounts";
import OfflineBadge from "@/components/OfflineBadge";

export default function MobileLayout({ children }: { children: React.ReactNode }){
  const { myTasks, pendingTasks } = useLiveCounts();
  return (
    <div className="min-h-[100dvh] bg-[#0e1117] text-[#e5e7eb]">
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/10">
        <div className="font-semibold flex items-center gap-2">
          WMS • Mobil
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
      <nav className="fixed bottom-0 left-0 right-0 bg-white/5 border-t border-white/10 flex justify-around py-3">
        <a href="/m/tasks" className="text-sm">📋 Görevlerim</a>
        <a href="/m/putaway" className="text-sm">📥 Putaway</a>
        <a href="/m/repl" className="text-sm">🔁 Repl</a>
        <a href="/m/ship" className="text-sm">🚚 Sevkiyat</a>
        <a href="/m/count" className="text-sm">🧮 Sayım</a>
      </nav>
      <div className="h-16" />
    </div>
  );
}
