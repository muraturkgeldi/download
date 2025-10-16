"use client";
import { collection, getDocs, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function ProductEdit(){
  const { sku:raw } = useParams<{sku:string}>(); const sku=decodeURIComponent(raw);
  const [docId,setDocId]=useState<string>(""); 
  const [data,setData]=useState<any>(null);
  const [newBc,setNewBc]=useState("");
  const { toast } = useToast();

  useEffect(()=>{(async()=>{
    const s=await getDocs(query(collection(db,"products"), where("sku","==",sku)));
    if (!s.empty){ 
      setDocId(s.docs[0].id); 
      setData(s.docs[0].data()); 
    }
  })();},[sku]);

  async function addUnique(){
    if (!newBc.trim()) return;
    try {
        const call = httpsCallable(getFunctions(), "addBarcodeUnique");
        await call({ sku, barcode: newBc.trim() });
        const s=await getDocs(query(collection(db,"products"), where("sku","==",sku)));
        setData(s.docs[0].data()); 
        setNewBc("");
        toast({ title: "Başarılı", description: "Barkod eklendi."});
    } catch (e: any) {
        toast({ title: "Hata", description: e.message, variant: "destructive"});
    }
  }

  if (!data) return <div className="p-4">Yükleniyor…</div>;
  return <div className="min-h-[100dvh] bg-black text-white p-4 space-y-3">
    <div className="text-lg font-semibold">{sku}</div>
    <div>{data.name}</div>
    <div className="text-xs">Barkodlar: {(data.barcodes||[]).join(", ")||"-"}</div>

    <div className="flex gap-2">
      <input value={newBc} onChange={e=>setNewBc(e.target.value)} placeholder="Yeni barkod"
             className="flex-1 bg-white/10 px-3 py-2 rounded" />
      <button onClick={addUnique} className="px-3 rounded bg-amber-700">Ekle</button>
    </div>
  </div>;
}
