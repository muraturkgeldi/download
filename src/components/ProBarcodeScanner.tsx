"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { beep } from "@/lib/beep";

type Device = { deviceId: string; label: string };

export default function ProBarcodeScanner({
  onDetected,
  onDevices,
  deviceId,
  setDeviceId,
  torch = true,
  // ROI: yüzde cinsinden iç boşluk (örn. 0.15 => %15 içerden kırp)
  inset = 0.15,
  // performans
  width = 1280,
  height = 720,
  fps = 24,
  sampleMs = 90,        // her kaç ms'de bir decode denensin
  successPauseMs = 600,  // doğru okuma sonrası kısa dur
  debounceSameMs = 1200, // aynı kodu arka arkaya yeme
  overlay = true,
}: {
  onDetected: (code: string) => void;
  onDevices?: (list: Device[]) => void;
  deviceId?: string | null;
  setDeviceId?: (id: string) => void;
  torch?: boolean;
  inset?: number;
  width?: number;
  height?: number;
  fps?: number;
  sampleMs?: number;
  successPauseMs?: number;
  debounceSameMs?: number;
  overlay?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement("canvas"));
  const streamRef = useRef<MediaStream | null>(null);
  const [loading, setLoading] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const [pausedUntil, setPausedUntil] = useState(0);
  const lastRef = useRef<{ code: string; t: number } | null>(null);
  const readerRef = useRef(new BrowserMultiFormatReader());
  const timerRef = useRef<number | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);

  // Kameraları al
  useEffect(() => {
    (async () => {
      const all = await navigator.mediaDevices.enumerateDevices();
      const vids = all.filter(d => d.kind === "videoinput").map(d => ({
        deviceId: d.deviceId, label: d.label || "Kamera"
      }));
      setDevices(vids);
      onDevices?.(vids);
      if (!deviceId && setDeviceId && vids.length) {
        // environment öncelikli
        const env = vids.find(d => /back|rear|environment/i.test(d.label));
        setDeviceId(env?.deviceId ?? vids[0].deviceId);
      }
    })();
    // cleanup: stop stream
    return () => {
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Akışı başlat
  const startStream = useCallback(async (id?: string | null) => {
    try {
      setLoading(true);
      // önce eskiyi kapat
      streamRef.current?.getTracks().forEach(t => t.stop());

      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: id ? { exact: id } : undefined,
          facingMode: id ? undefined : { ideal: "environment" },
          width: { ideal: width },
          height: { ideal: height },
          frameRate: { ideal: fps }
        },
        audio: false
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Don't await play here, use onLoadedMetadata to prevent race conditions
      }
      setLoading(false);
    } catch (e) {
      console.error("Camera start error", e);
      setLoading(false);
    }
  }, [fps, height, width]);

  // device değişince akışı yeniden başlat
  useEffect(() => {
    startStream(deviceId);
  }, [deviceId, startStream]);

  // Torch kontrolü
  useEffect(() => {
    if (!torch) return;
    (async () => {
      const track = streamRef.current?.getVideoTracks?.()[0];
      const caps = track?.getCapabilities?.();
      if (caps?.torch) {
        try {
          await track!.applyConstraints({ advanced: [{ torch: torchOn }] });
        } catch (e) {
          console.warn("Torch not supported:", e);
        }
      }
    })();
  }, [torchOn, torch]);

  // ROI + decode döngüsü
  useEffect(() => {
    let dead = false;
    const reader = readerRef.current;
    const loop = async () => {
      if (dead) return;
      const now = Date.now();
      if (now < pausedUntil) {
        timerRef.current = window.setTimeout(loop, 30);
        return;
      }
      const v = videoRef.current;
      if (v && v.videoWidth && v.videoHeight) {
        const cw = v.videoWidth;
        const ch = v.videoHeight;
        const padX = cw * inset;
        const padY = ch * inset;
        const sx = padX;
        const sy = padY;
        const sw = cw - padX * 2;
        const sh = ch - padY * 2;

        const c = canvasRef.current;
        c.width = sw;
        c.height = sh;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.drawImage(v, sx, sy, sw, sh, 0, 0, sw, sh);
          try {
            const res = await reader.decodeFromCanvas(c);
            if (res) {
              const code = res.getText().trim();
              const t = Date.now();
              if (lastRef.current && lastRef.current.code === code && t - lastRef.current.t < debounceSameMs) {
                // aynı kod, yutma
              } else {
                lastRef.current = { code, t };
                if (navigator.vibrate) navigator.vibrate(20);
                beep(70, 900, 0.12);
                onDetected(code);
                setPausedUntil(Date.now() + successPauseMs);
              }
            }
          } catch {
            // no code this frame
          }
        }
      }
      timerRef.current = window.setTimeout(loop, sampleMs);
    };
    loop();
    return () => {
      dead = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [inset, onDetected, sampleMs, successPauseMs, debounceSameMs, pausedUntil]);

  const handleVideoPlay = () => {
    if (videoRef.current) {
        videoRef.current.play().catch(e => {
            if (e.name !== 'AbortError') {
                console.error("Video play failed:", e);
            }
        });
    }
  }

  return (
    <div className="relative w-full aspect-[3/4] bg-black rounded-xl overflow-hidden">
      {/* Kamera seçimi */}
      {devices.length > 1 && setDeviceId && (
        <div className="absolute top-2 left-2 z-10">
          <select
            value={deviceId ?? ""}
            onChange={(e) => setDeviceId(e.target.value)}
            className="bg-black/60 text-white text-[11px] rounded px-2 py-1 border border-white/20"
          >
            {devices.map(d => (
              <option key={d.deviceId} value={d.deviceId}>{d.label || "Kamera"}</option>
            ))}
          </select>
        </div>
      )}

      <video ref={videoRef} className="w-full h-full object-cover" muted playsInline onLoadedMetadata={handleVideoPlay} />
      {overlay && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              boxShadow: "inset 0 0 0 9999px rgba(0,0,0,0.35)",
              clipPath: `inset(${inset*100}% ${inset*100}% ${inset*100}% ${inset*100}%)`
            }}
          />
          <div className="absolute inset-[15%] rounded-2xl border-2 border-white/40" />
          <div className="absolute left-1/2 top-[15%] -translate-x-1/2 h-1/2 w-[1px] bg-white/25" />
        </div>
      )}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-white/70 text-sm">
          Kamera açılıyor…
        </div>
      )}
      {torch && (
        <button
          onClick={() => setTorchOn(x => !x)}
          className="absolute bottom-2 right-2 bg-white/10 rounded-xl px-3 py-2 text-xs"
        >
          {torchOn ? "💡 Kapat" : "🔦 Aç"}
        </button>
      )}
    </div>
  );
}
