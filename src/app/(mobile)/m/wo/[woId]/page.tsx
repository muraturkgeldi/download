'use client';
import { db, app } from '@/lib/firebase/config';
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable, getFunctions } from 'firebase/functions';
import { useEffect, useState } from 'react';

export default function WoMobile({ params }: { params: { woId: string } }) {
  const id = params.woId;
  const [wo, setWo] = useState<any>(null);
  const fn = httpsCallable(getFunctions(app), 'completeStep');

  useEffect(
    () => onSnapshot(doc(db, 'work_orders', id), (s) => setWo({ id: s.id, ...s.data() })),
    [id]
  );

  async function finishStep() {
    const g = Number(
      (document.getElementById('good') as HTMLInputElement).value || 0
    );
    const s = Number(
      (document.getElementById('scrap') as HTMLInputElement).value || 0
    );
    await fn({ woId: id, goodQty: g, scrapQty: s });
  }

  if (!wo) return <div>Yükleniyor...</div>;
  const step = wo.steps?.[wo.currentIndex];
  return (
    <div className="p-3 space-y-3 text-sm">
      <div className="font-semibold text-lg">WO {wo.id}</div>
      {step ? (
        <>
          <div className="bg-white/5 p-3 rounded-xl">
            <div>Adım: {step.name}</div>
            <div>Girdi: {step.inputSku || '-'}</div>
            <div>Çıktı: {step.outputSku}</div>
            <div className="mt-2 flex gap-2">
              <input
                id="good"
                type="number"
                placeholder="Üretim miktarı"
                className="px-3 py-2 rounded bg-white/10"
              />
              <input
                id="scrap"
                type="number"
                placeholder="Hurda"
                className="px-3 py-2 rounded bg-white/10"
              />
            </div>
            <button
              onClick={finishStep}
              className="mt-2 px-3 py-2 rounded bg-emerald-600"
            >
              Adımı Tamamla
            </button>
          </div>
        </>
      ) : (
        <div className="text-emerald-400 font-semibold">
          Tüm adımlar tamamlandı ✅
        </div>
      )}
    </div>
  );
}
