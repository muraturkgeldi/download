"use client";
import { useState, useEffect } from "react";
import { useDesktopStore } from "@/hooks/useDesktopStore";
import { APP_REGISTRY } from "./AppRegistry";
import AppLauncher from "./AppLauncher";
import { AuthFlowLogo } from "../icons";
import SignOutButton from "../SignOutButton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


export default function Dock() {
  const [openLauncher, setOpenLauncher] = useState(false);
  const { toggleApp, isOpen } = useDesktopStore();
  const [time, setTime] = useState('');


  useEffect(() => {
    const updateClock = () => {
      setTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <div 
        className="fixed bottom-4 left-1/2 -translate-x-1/2 h-16 bg-gray-900/60 backdrop-blur-xl flex items-center gap-2 px-3 select-none z-[9998] rounded-2xl border border-white/20"
      >
        <TooltipProvider>
          <Tooltip>
              <TooltipTrigger asChild>
                <button
                    className={`h-12 w-12 p-0 flex items-center justify-center rounded-full hover:bg-white/20 ${
                      openLauncher ? 'bg-blue-600/80' : ''
                    }`}
                    onClick={() => setOpenLauncher(v => !v)}
                  >
                    <AuthFlowLogo className="h-7 w-7 text-white" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                  <p>Başlat</p>
              </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        
        <div className="h-8 w-px bg-white/20 mx-1"></div>

        {/* Pinned and open apps */}
        <div className="flex items-center gap-1">
          {APP_REGISTRY.map(def => {
            const active = isOpen(def.id);
            return (
              <TooltipProvider key={def.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => toggleApp(def.id, def.title)}
                      className="h-12 w-12 rounded-xl hover:bg-white/10 relative flex items-center justify-center transition-all"
                    >
                      <span className="text-3xl drop-shadow-lg">{def.icon ?? "🧩"}</span>
                      {active && <div className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-5 rounded-full bg-emerald-400"></div>}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{def.title}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
        
        <div className="h-8 w-px bg-white/20 mx-1"></div>
        
        <div className="flex items-center gap-2 text-sm font-mono pr-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                   <SignOutButton variant="icon" className="h-10 w-10 hover:bg-white/20 rounded-full" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>Çıkış Yap</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span>{time}</span>
        </div>

      </div>

      {openLauncher && <AppLauncher onClose={() => setOpenLauncher(false)} />}
    </>
  );
}
