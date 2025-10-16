"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type WinInstance = {
  id: string;            // "logs", "tasks"...
  title: string;
  z: number;
  x: number;
  y: number;
  w: number;
  h: number;
  maximized?: boolean;
  props?: any;
};

type DesktopState = {
  windows: WinInstance[];
  zMax: number;
  openApp: (id: string, title: string, props?: any) => void;
  closeApp: (id: string) => void;
  focusApp: (id: string) => void;
  isOpen: (id: string) => boolean;
  toggleApp: (id: string, title: string) => void;
  moveResize: (id: string, p: Partial<Pick<WinInstance, "x"|"y"|"w"|"h">>) => void;
  setMaximized: (id: string, v: boolean) => void;
  reset: () => void;
};

const DEFAULT_W = 900;
const DEFAULT_H = 600;

export const useDesktopStore = create<DesktopState>()(
  persist(
    (set, get) => ({
      windows: [],
      zMax: 1,

      openApp: (id, title, props) => {
        const { windows, zMax } = get();
        const existing = windows.find(w => w.id === id);
        if (existing) return get().focusApp(id);

        // basit konum serpme
        const offset = 24 * windows.length;
        const x = 80 + offset;
        const y = 80 + offset;

        set({
          windows: [
            ...windows,
            { id, title, z: zMax + 1, x, y, w: DEFAULT_W, h: DEFAULT_H, maximized: false, props }
          ],
          zMax: zMax + 1,
        });
      },

      closeApp: (id) =>
        set(s => ({ windows: s.windows.filter(w => w.id !== id) })),

      focusApp: (id) =>
        set(s => {
          const z = s.zMax + 1;
          return {
            zMax: z,
            windows: s.windows.map(w => (w.id === id ? { ...w, z } : w)),
          };
        }),

      isOpen: (id) => !!get().windows.find(w => w.id === id),

      toggleApp: (id, title) => {
        const { isOpen, focusApp, openApp } = get();
        isOpen(id) ? focusApp(id) : openApp(id, title);
      },

      moveResize: (id, p) =>
        set(s => ({
          windows: s.windows.map(w => (w.id === id ? { ...w, ...p } : w)),
        })),

      setMaximized: (id, v) =>
        set(s => ({
          windows: s.windows.map(w => (w.id === id ? { ...w, maximized: v } : w)),
        })),

      reset: () => set({ windows: [], zMax: 1 }),
    }),
    {
      name: "desktop-windows-v1", // localStorage key
      partialize: (s) => ({ windows: s.windows, zMax: s.zMax }),
      version: 1,
    }
  )
);
