"use client";
import SignOutButton from "@/components/SignOutButton";
import dynamic from "next/dynamic";

// Dynamically import WindowManager with SSR turned off
const WindowManager = dynamic(
  () => import("@/components/desktop/WindowManager"),
  { ssr: false }
);


export default function DesktopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0e1117] text-[#e5e7eb]">
       <header className="h-12 px-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
        <div className="font-semibold">WMS • Desktop</div>
        <SignOutButton />
      </header>
      <main className="p-4">
        <WindowManager />
        {children}
      </main>
    </div>
  );
}
