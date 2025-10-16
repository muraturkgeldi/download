'use client';
import { useAppStore } from '@/hooks/useAppStore';
import { useTheme } from '@/components/ThemeProvider';

function ThemeQuickSwitch() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-muted">Tema</span>
      <select value={theme} onChange={(e)=>setTheme(e.target.value as any)} className="bg-white/5 border border-white/10 rounded px-2 py-1 text-white">
        <option value="light">Gün</option>
        <option value="dark">Koyu</option>
        <option value="night">Gece</option>
        <option value="warehouse">Depo</option>
      </select>
    </div>
  );
}

export default function SettingsWindow() {
  const role = useAppStore((s) => s.session.role);
  return (
    <div className="p-4 text-sm space-y-4 text-white/90">
      <div>
        Rol: <b>{role ?? '-'}</b>
      </div>
      <ThemeQuickSwitch />
      <div className="opacity-80 text-xs">
        Buraya tema, performans, pencere davranışları vb. ayarlar gelecek.
      </div>
    </div>
  );
}
