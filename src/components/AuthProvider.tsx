"use client";
import { onAuthStateChanged, getAuth, User, getIdTokenResult } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppStore } from "@/hooks/useAppStore";
import { app } from "@/lib/firebase/config";
import { tagUser } from "@/lib/sentry.client";


type Role = "admin" | "supervisor" | "user" | "viewer" | null;
type UserCtx = { uid: string | null; email?: string | null, role: Role; ready: boolean };
const Ctx = createContext<UserCtx>({ uid: null, role: null, ready: false });
export const useUser = () => useContext(Ctx);

function isMobileUA() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const setSession = useAppStore((s) => s.setSession);
  const { ready } = useAppStore((s) => s);
  const r = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserCtx>({ uid: null, role: null, ready: false });

  useEffect(() => {
    const auth = getAuth(app);
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setSession({
          uid: null,
          email: null,
          role: null,
          isLocked: false,
          pinEnabled: false,
        });
        setUser({ uid: null, role: null, ready: true });
        tagUser(); // Clear sentry user
        useAppStore.setState({ ready: true });
        
        const publicRoutes = ["/login", "/register", "/forgot-password"];
        if (!publicRoutes.includes(pathname)) {
          r.replace("/login");
        }
        return;
      }

      const token = await getIdTokenResult(u);
      const role = (token.claims.role as Role) || "user";
      
      const sessionData = {
        uid: u.uid,
        email: u.email,
        role: role,
      };

      setSession(sessionData);
      setUser({ ...sessionData, ready: true });
      tagUser({ uid: u.uid, role: role });
      useAppStore.setState({ ready: true });

      (window as any).__uid = u.uid;
      (window as any).__role = role;
      
      const authRoutes = ["/login", "/register", "/forgot-password"];
      if (authRoutes.includes(pathname) || pathname === "/") {
        r.replace(isMobileUA() ? "/m/home" : "/desktop-simulator");
      }

      // Admin koruması
      if (pathname.startsWith('/d/admin') && role !== 'admin') {
        r.replace('/desktop-simulator');
      }
    });
    return () => unsub();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, r]);

  return <Ctx.Provider value={user}>{children}</Ctx.Provider>;
}
