'use client';

import React from 'react';
import Draggable from 'react-draggable';
import { X } from 'lucide-react';
import type { WinInstance } from '@/hooks/useDesktopStore';
import { useDesktopStore } from '@/hooks/useDesktopStore';
import { APP_REGISTRY, type AppDef } from './AppRegistry';

type WindowProps = {
  win: WinInstance;
};

export default function Window({ win }: WindowProps) {
  const { closeApp, focusApp } = useDesktopStore();
  const nodeRef = React.useRef(null);
  
  const def = APP_REGISTRY.find((a) => a.id === win.id);
  if (!def) return null;
  const App = def.lazy;

  return (
    <Draggable
      nodeRef={nodeRef}
      handle=".window-header"
      bounds="parent"
      onStart={() => focusApp(win.id)}
    >
      <div
        ref={nodeRef}
        className="absolute top-20 left-16 w-[900px] h-[600px] rounded-lg border border-white/10 bg-gray-900/80 backdrop-blur-lg shadow-2xl flex flex-col"
        style={{ zIndex: win.z }}
        onMouseDown={() => focusApp(win.id)}
      >
        <div className="window-header flex items-center justify-between px-3 h-10 border-b border-white/10 cursor-grab">
          <div className="font-medium flex items-center gap-2">
            <span className="text-lg">{def.icon}</span>
            {win.title}
          </div>
          <button
            className="p-1 rounded-full bg-transparent hover:bg-red-500/80"
            onClick={() => closeApp(win.id)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="w-full flex-1 overflow-auto">
          <App {...win.props} />
        </div>
      </div>
    </Draggable>
  );
}
