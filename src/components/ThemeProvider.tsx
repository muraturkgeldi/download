"use client";
import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark" | "night" | "warehouse";
const ThemeCtx = createContext<{theme:Theme; setTheme:(t:Theme)=>void}>({theme:"dark", setTheme:()=>{}});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => (typeof window !== "undefined" ? (localStorage.getItem("theme") as Theme) : null) || "dark");

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("theme", theme);
      const root = document.documentElement;
      root.classList.remove("theme-light","theme-dark","theme-night","theme-warehouse");
      root.classList.add(`theme-${theme}`);
    }
  }, [theme]);

  return <ThemeCtx.Provider value={{theme,setTheme}}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
