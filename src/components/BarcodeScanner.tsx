"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { beep } from "@/lib/beep";

export default function BarcodeScanner({
  onDetected,
  torch = false,
  debounceSameMillis = 1200, // aynı kodu peş peşe yutmayı engelle
}: {
  onDetected: (code: string) => void;
  torch?: boolean;
  debounceSameMillis?: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const codeReader = useRef<BrowserMultiFormatReader>();
  const lastRef = useRef<{ code: string; t: number } | null>(null);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    codeReader.current = reader;

    reader
      .decodeFromVideoDevice(undefined, videoRef.current!, (res) => {
        if (!res) return;
        const code = res.getText().trim();
        const now = Date.now();
        if (lastRef.current && lastRef.current.code === code && now - lastRef.current.t < debounceSameMillis) {
          return; // aynı kodu kısa aralıkla tekrar etme
        }
        lastRef.current = { code, t: now };
        if (navigator.vibrate) navigator.vibrate(20);
        beep(70, 900, 0.12);
        onDetected(code);
      })
      .then(() => setLoading(false))
      .catch((err) => console.error("Scanner error:", err));

    return () => codeReader.current?.reset();
  }, [onDetected, debounceSameMillis]);

  // Torch toggle
  useEffect(() => {
    if (!torch) return;
    (async () => {
      const track = videoRef.current?.srcObject?.getTracks().find((t) => t.kind === "video") as MediaStreamTrack | undefined;
      const caps = track?.getCapabilities?.();
      if (caps?.torch) {
        try {
          await track.applyConstraints({ advanced: [{ torch: torchOn }] });
        } catch (e) {
          console.warn("Torch not supported:", e);
        }
      }
    })();
  }, [torchOn, torch]);

  return (
    <div className="relative w-full aspect-[3/4] bg-black rounded-xl overflow-hidden">
      <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-white/70 text-sm">
          Kamera açılıyor…
        </div>
      )}
      {torch && (
        <button
          onClick={() => setTorchOn((x) => !x)}
          className="absolute bottom-2 right-2 bg-white/10 rounded-xl px-3 py-2 text-xs"
        >
          {torchOn ? "💡 Kapat" : "🔦 Aç"}
        </button>
      )}
    </div>
  );
}
