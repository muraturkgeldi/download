"use client";
import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useSearchParams, useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import ProBarcodeScanner from "@/components/ProBarcodeScanner";
import { ensureNotifyPermission, pop } from "@/lib/notify";
import { logEvent } from "@/lib/logger";

export default function ProductQuickNew(){
  const sp=useSearchParams(); 
  const preset=sp.get("barcode")||""; 
  const r=useRouter();
  const [sku,setSku]=useState(""); 
  const [name,setName]=useState("");
  const [barcodes,setBarcodes]=useState<string[]>(preset?[preset]:[]);
  const [price, setPrice] = useState<string>("");
  const [camId, setCamId] = useState<string|null>(null);
  const [busy, setBusy] = useState(false);

  const addBarcode = (b:string) => {
    const n = String(b).trim();
    if (!n || barcodes.includes(n)) return;
    setBarcodes(prev=>[...prev, n]);
  };

  const removeBarcode = (b:string) => setBarcodes(prev=>prev.filter(x=>x!==b));
  
  const canSave = useMemo(()=> sku && name && barcodes.length>0, [sku,name,barcodes]);

  const save = async ()=>{
    if (!canSave || busy) return;
    setBusy(true);
    try {
        await addDoc(collection(db,"products"), { 
            sku: sku.trim().toUpperCase(), 
            name, 
            barcodes,
            unit_price: Number(price||0),
        });
        await logEvent({ level:"info", action:"product.create", data:{ sku: sku.trim().toUpperCase() } });
        pop("Ürün oluşturuldu", `${sku} • ${name}`);
        r.replace(`/m/products/${encodeURIComponent(sku.trim().toUpperCase())}`);
    } catch (e) {
        console.error(e);
        alert("Kaydederken hata oluştu");
    } finally {
        setBusy(false);
    }
  };

  return <div className="min-h-[100dvh] bg-black text-white p-4 space-y-3">
    <div className="text-lg font-semibold">Ürün Hızlı Ekle</div>
    <input placeholder="SKU" className="w-full bg-white/10 px-3 py-2 rounded" value={sku} onChange={e=>setSku(e.target.value)}/>
    <input placeholder="Ürün adı" className="w-full bg-white/10 px-3 py-2 rounded" value={name} onChange={e=>setName(e.target.value)}/>
    <input placeholder="Birim Fiyat" type="number" className="w-full bg-white/10 px-3 py-2 rounded" value={price} onChange={e=>setPrice(e.target.value)}/>
    
    <div className="rounded-2xl border border-white/10 p-3 space-y-2">
      <div className="text-sm font-medium">Barkod Tara/Ekle</div>
      <ProBarcodeScanner onDetected={addBarcode} deviceId={camId} setDeviceId={setCamId} inset={0.22} fps={24} sampleMs={120} successPauseMs={600}/>
      <div className="flex flex-wrap gap-2 mt-2">
          {barcodes.map(b=>(
            <span key={b} className="px-2 py-1 rounded bg-white/10 text-xs inline-flex items-center">
              {b} <button onClick={()=>removeBarcode(b)} className="ml-2 text-white/60 hover:text-white">✕</button>
            </span>
          ))}
           {!barcodes.length && <div className="text-xs text-white/50">Barkod eklemek için tarama yapın.</div>}
        </div>
    </div>
    
    <button onClick={save} disabled={!canSave || busy} className="w-full py-3 rounded bg-emerald-600 disabled:opacity-50">{busy ? "Kaydediliyor..." : "Kaydet"}</button>
  </div>;
}
