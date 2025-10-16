"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { useAppStore } from "@/hooks/useAppStore";
import { touchPresence } from "@/lib/realtime/presence";
import { usePathname } from "next/navigation";
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Laptop, Smartphone } from "lucide-react";

type Presence = {
  at: number;
  page: string;
  device: "mobile" | "desktop";
  uid: string;
};

export default function PresenceIndicator() {
  const [list, setList] = useState<Presence[]>([]);
  const { uid } = useAppStore(s => s.session);
  const pathname = usePathname();

  useEffect(() => {
    if (!uid) return;
    const interval = setInterval(() => {
      touchPresence(uid, pathname, "desktop");
    }, 15000);
    touchPresence(uid, pathname, "desktop"); // initial touch
    return () => clearInterval(interval);
  }, [uid, pathname]);

  useEffect(() => {
    const CUTOFF = Date.now() - 2 * 60 * 1000; // 2 minutes ago
    const q = query(collection(db, "presence"), where("at", ">", CUTOFF));
    const unsub = onSnapshot(q, snap => {
      setList(snap.docs.map(d => ({ uid: d.id, ...d.data() } as Presence)));
    });
    return () => unsub();
  }, []);

  if (!list.length) return null;

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1.5">
        {list.map(p => (
          <Tooltip key={p.uid}>
            <TooltipTrigger>
              <div className="h-5 w-5 rounded-full bg-emerald-500/80 grid place-items-center">
                 {p.device === 'mobile' ? <Smartphone size={12}/> : <Laptop size={12}/>}
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">
                Kullanıcı: {p.uid.slice(0, 6)}...
                <br />
                Sayfa: {p.page}
              </p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
