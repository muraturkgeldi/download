"use client";
import { APP_REGISTRY } from "./AppRegistry";
import { useDesktopStore } from "@/hooks/useDesktopStore";
import { useAppStore } from "@/hooks/useAppStore";

type Props = { onClose: () => void };

export default function AppLauncher({ onClose }: Props) {
  const role = useAppStore(s => s.session.role ?? "user");
  const openApp = useDesktopStore(s => s.openApp);
  const apps = APP_REGISTRY.filter(a => !a.allowRoles || a.allowRoles.includes(role as any));

  return (
    <div className="fixed inset-0 z-[999]">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-[680px] max-w-[92vw]
                      rounded-3xl border border-white/10 bg-gray-900/90 backdrop-blur-xl p-4 shadow-2xl">
        <div className="text-sm text-white/70 mb-3">Uygulamalar</div>
        <div className="grid grid-cols-4 gap-3">
          {apps.map(app => (
            <button key={app.id}
              onClick={() => { openApp(app.id, app.title); onClose(); }}
              className="rounded-2xl bg-white/5 hover:bg-white/10 p-4 text-left transition">
              <div className="text-3xl">{app.icon ?? "🧩"}</div>
              <div className="text-sm mt-2 text-white/90">{app.title}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
