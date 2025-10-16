"use client";
import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useToast } from "@/hooks/use-toast";

export default function Seeder(){
  const { toast } = useToast();

  async function seed(){
    try {
      // Ürünler
      await addDoc(collection(db,"products"), { sku:"SKU-1001", name:"Vida 6mm", barcodes:["1001"] });
      await addDoc(collection(db,"products"), { sku:"SKU-2002", name:"Somun 8mm", barcodes:["2002"] });
      // Receiving + lines
      const rec = await addDoc(collection(db,"receivings"), { code:`RCV-${Date.now()}`, status:"pending", date:new Date().toISOString().slice(0,10) });
      await addDoc(collection(db,"receiving_lines"), { receivingId: rec.id, sku:"SKU-1001", qty:20, rcvLoc:"RCV", to:"A01" });
      await addDoc(collection(db,"receiving_lines"), { receivingId: rec.id, sku:"SKU-2002", qty:10, rcvLoc:"RCV", to:"A02" });
      toast({ title: "Başarılı", description: "Seeder tamam. Receiving ekranından Confirm et."});
    } catch(e: any) {
      toast({ title: "Hata", description: e.message, variant: "destructive" });
    }
  }
  return <div className="p-3"><button onClick={seed} className="px-3 py-2 rounded bg-amber-700">Demo veriyi yükle</button></div>;
}
