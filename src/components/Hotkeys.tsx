"use client";
import { useEffect } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { useDesktopStore } from "@/hooks/useDesktopStore";

export default function Hotkeys() {
  const { setTheme } = useTheme();
  const openApp = useDesktopStore(s => s.openApp)
  
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // This is a bit of a hack, we should probably have a more robust way to open the launcher
        const dockButton = Array.from(document.querySelectorAll('button')).find(el => el.textContent?.includes('Başlat'));
        dockButton?.click();
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") setTheme("dark");
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "l") setTheme("light");
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [setTheme]);
  return null;
}
