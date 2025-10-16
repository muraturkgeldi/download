"use client";
import { useEffect, useState } from "react";
import { Rnd } from "react-rnd";
import { useDesktopStore } from "@/hooks/useDesktopStore";
import { APP_REGISTRY } from "./AppRegistry";
import { X, Square, Minus } from "lucide-react";
import GlobalSearch from "../GlobalSearch";

export default function WindowManager() {
  const { windows, closeApp, focusApp, moveResize, setMaximized } = useDesktopStore();
  const [viewport, setViewport] = useState<{w:number;h:number}>({ w: 0, h: 0 });

  useEffect(() => {
    const upd = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    upd();
    window.addEventListener("resize", upd);
    return () => window.removeEventListener("resize", upd);
  }, []);

  const taskbarH = 56; // Dock yüksekliği (approx)

  return (
    <>
      {windows.map(w => {
        const def = APP_REGISTRY.find(a => a.id === w.id);
        if (!def) return null;
        const App = def.lazy;

        const boundsW = Math.max(320, viewport.w || 0);
        const boundsH = Math.max(240, (viewport.h || 0) - taskbarH);

        // Maximize konum/ölçü hesabı
        const maxRect = { x: 0, y: 0, w: boundsW, h: boundsH };

        const onHeaderDoubleClick = () => {
          if (!viewport.w) return;
          setMaximized(w.id, !w.maximized);
          if (!w.maximized) {
            moveResize(w.id, { x: maxRect.x, y: maxRect.y, w: maxRect.w, h: maxRect.h });
          }
        };

        return (
          <Rnd
            key={w.id}
            default={{ x: w.x, y: w.y, width: String(w.w), height: String(w.h) }}
            position={w.maximized ? { x: maxRect.x, y: maxRect.y } : { x: w.x, y: w.y }}
            size={w.maximized ? { width: String(maxRect.w), height: String(maxRect.h) } : { width: String(w.w), height: String(w.h) }}
            onDragStart={() => focusApp(w.id)}
            onResizeStart={() => focusApp(w.id)}
            onDragStop={(_, data) => moveResize(w.id, { x: data.x, y: data.y })}
            onResizeStop={(_, __, ref, ___, pos) => {
              moveResize(w.id, {
                w: ref.offsetWidth,
                h: ref.offsetHeight,
                x: pos.x,
                y: pos.y,
              });
            }}
            enableResizing={!w.maximized}
            dragHandleClassName="window-header"
            disableDragging={!!w.maximized}
            minWidth={560}
            minHeight={360}
            bounds="parent"
            style={{ zIndex: w.z }}
            className="absolute flex flex-col"
          >
            <div className="w-full h-full rounded-lg border border-white/10 bg-gray-900/80 backdrop-blur-lg shadow-2xl overflow-hidden flex flex-col"
                 onMouseDown={() => focusApp(w.id)}>
              {/* Başlık */}
              <div
                className="window-header flex items-center justify-between pl-3 pr-1 h-10 border-b border-white/10 select-none cursor-grab"
                onDoubleClick={onHeaderDoubleClick}
              >
                <div className="font-medium flex items-center gap-2 text-sm">
                  <span className="text-lg">{def.icon}</span>
                  <span>{w.title}</span>
                </div>
                <div className="flex items-center gap-1">
                   <button
                    className="h-8 w-8 flex items-center justify-center p-1 rounded-full bg-transparent hover:bg-white/20"
                    title={w.maximized ? "Geri al" : "Tam ekran"}
                    onClick={() => setMaximized(w.id, !w.maximized)}
                  >
                    <Square className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => closeApp(w.id)}
                    className="h-8 w-8 flex items-center justify-center p-1 rounded-full bg-transparent hover:bg-red-500/80"
                    title="Kapat"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* İçerik */}
              <div className="w-full flex-1 overflow-auto">
                <App {...w.props} />
              </div>
            </div>
          </Rnd>
        );
      })}
    </>
  );
}
