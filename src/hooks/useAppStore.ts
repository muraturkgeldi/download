'use client';
import { create } from 'zustand';

type SessionState = {
  uid: string | null;
  email: string | null;
  role: 'admin' | 'user' | null;
  isLocked: boolean;
  pinEnabled: boolean;
};

type AppState = {
  ready: boolean;
  session: SessionState;
  setReady: (v: boolean) => void;
  setSession: (p: Partial<SessionState>) => void;
  modules: Record<string, any>;
  updateGlobal: (key: string, value: any) => void;
};

export const useAppStore = create<AppState>((set) => ({
  ready: false,
  session: { uid: null, email: null, role: null, isLocked: false, pinEnabled: false },
  modules: {},
  setReady: (v) => set({ ready: v }),
  setSession: (p) => set((s) => ({ session: { ...s.session, ...p } })),
  updateGlobal: (key, value) => {
    set((state) => ({
      modules: {
        ...state.modules,
        [key]: value,
      },
    }));
  },
}));
