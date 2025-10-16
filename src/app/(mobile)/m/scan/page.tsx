"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";
import { validateCode128B } from "@/lib/barcode/code128";
import { buzzOk, buzzErr } from "@/lib/mobile/haptics";
import { parseGS1, toUDI } from "@/lib/gs1";

export default function ScanRouter() {
  const r = useRouter();
  const [busy, setBusy] = useState(false);
  const [camId, setCamId] = useState<string | null>(null);
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const [stable,setStable]=useState<string>("");
  const [buf,setBuf]=useState<string[]>([]);
  const NEED=3; // üst üste 3 aynı okuma

  const refs = {
    code: useRef<HTMLInputElement>(null),
    qty: useRef<HTMLInputElement>(null)
  };

  async function onDetected(code: string) {
    if (busy) return;
    setBusy(true);
    const b = code.replace(/\s+/g, "");
    
    // GS1/UDI Parse
    try {
        const gs = parseGS1(b);
        if (gs["01"]) { // GTIN varsa UDI kabul et
            const udi = toUDI(gs);
            console.log("UDI Detected", udi);
            // Burada UDI ile ilgili bir sayfaya yönlendirebilirsin
            // r.replace(`/m/udi/${udi.di}`);
        }
    } catch (e) {
        console.warn("Not a valid GS1/UDI string", e);
    }


    const { ok, reason } = validateCode128B(b);
    if (!ok) {
        setErr(`Geçersiz Code128 (${reason})`);
        buzzErr();
        setBusy(false);
        return;
    }
    buzzOk();
    setErr("");
    try {
      const hit = await getDocs(
        query(collection(db, "products"), where("barcodes", "array-contains", b))
      );
      if (!hit.empty) {
        const sku = (hit.docs[0].data() as any).sku;
        r.replace(`/m/products/${encodeURIComponent(sku)}?from=scan`);
      } else {
        r.replace(`/m/products/new?barcode=${encodeURIComponent(b)}`);
      }
    } catch (e) {
      console.error("Scan detection error:", e);
      buzzErr();
      setBusy(false);
    }
  }
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Enter" && val && !err) {
            if (document.activeElement === refs.code.current) {
                const r = validateCode128B(val);
                if (r.ok) {
                    buzzOk();
                    refs.qty.current?.focus();
                } else {
                    buzzErr();
                }
            } else if (document.activeElement === refs.qty.current) {
                buzzOk();
                onDetected(val);
                refs.code.current?.focus();
                setVal("");
            }
        }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [val, err, refs.code, refs.qty]);


  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-3">
      <div className="text-lg font-semibold mb-2">Barkod Tara</div>

      <div className="relative rounded-xl overflow-hidden">
        <ProBarcodeScanner
            onDetected={(code) => {
              const txt = code.trim();
              if (!txt) return;
              setBuf(prev => {
                const arr = (prev[0] === txt) ? [txt, ...prev].slice(0, NEED) : [txt];
                if (arr.length === NEED && arr.every(c => c === txt)) {
                  setStable(txt);
                  onDetected(txt);
                }
                return arr;
              });
            }}
            deviceId={camId}
            setDeviceId={setCamId}
            inset={0.2}
            sampleMs={120}
            successPauseMs={500}
        />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="w-3/4 h-16 border-4 border-emerald-400 rounded-xl bg-emerald-400/10"></div>
        </div>
      </div>
      <div className="text-xs text-center h-4">{stable ? `OK: ${stable}` : "Taranıyor..."}</div>
      
      <input
        ref={refs.code}
        autoFocus
        value={val}
        onChange={(e) => {
          const v = e.target.value.trim();
          setVal(v);
          const r = validateCode128B(v);
          setErr(r.ok ? "" : "Geçersiz Code128 (" + r.reason + ")");
        }}
        placeholder="Barkodu okut ya da yaz"
        className={`w-full px-3 py-2 rounded bg-white/10 ${
          err ? "border border-rose-500" : ""
        }`}
      />
      <div className="text-xs text-rose-400 h-4">{err}</div>
       <button
        disabled={!val || !!err || busy}
        onClick={() => onDetected(val)}
        className="w-full px-3 py-2 rounded bg-emerald-600 disabled:opacity-50"
      >
        Devam
      </button>
    </div>
  );
}
