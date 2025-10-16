"use client";
import { useAuthListener } from "@/hooks/useAuthListener";
import { useAppStore } from "@/hooks/useAppStore";
import LockScreen from "@/components/LockScreen";
import { Loader2 } from "lucide-react";

export default function AppLoader({ children }: { children: React.ReactNode }) {
  useAuthListener();
  const ready = useAppStore((s) => s.ready);
  const { uid, isLocked, pinEnabled } = useAppStore((s) => s.session);

  if (!ready) {
      return (
        <div className="flex h-screen items-center justify-center bg-background">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
    );
  };
  if (uid && pinEnabled && isLocked) return <LockScreen />;

  return <>{children}</>;
}
