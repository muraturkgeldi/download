'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/hooks/useAppStore';
import { useDesktopStore } from '@/hooks/useDesktopStore';
import { APP_REGISTRY } from '@/apps/desktop/AppRegistry';
import { useRouter } from 'next/navigation';

export default function DesktopSimulatorPage() {
    return (
    <div className="p-6 text-sm">
      <div className="text-lg font-semibold mb-3">Desktop Simulator</div>
      <p>Bu sayfa, masaüstü pencereleri ve launcher akışlarını izole test etmek için örnek sayfa.</p>
    </div>
  );
}
