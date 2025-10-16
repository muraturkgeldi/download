"use client";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "@/lib/firebase/config";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useParams } from "next/navigation";


export default function RcvFromAsnPage() {
    const { asnId } = useParams() as { asnId: string };
    const [asn, setAsn] = useState<any>(null);
    const [lines, setLines] = useState<any[]>([]);
    const [selectedLine, setSelectedLine] = useState<any>(null);
    const [recvQty, setRecvQty] = useState("");
    const [lot, setLot] = useState("");
    const [expiry, setExpiry] = useState("");

    useEffect(() => {
        if (!asnId) return;
        const unsubAsn = onSnapshot(doc(db, "asn", asnId), (doc) => {
            setAsn({ id: doc.id, ...doc.data() });
        });
        const unsubLines = onSnapshot(doc(db, "asn_lines", asnId), (doc) => {
             setLines(doc.data()?.lines || []);
        });

        return () => {
            unsubAsn();
            unsubLines();
        };
    }, [asnId]);

    async function receiveLine(line: any) {
        if (!line) return;
        const call = httpsCallable(getFunctions(app), "rcvFromASN");
        try {
            await call({ 
                asnLineId: line.id, 
                recvQty: Number(recvQty), 
                lot, 
                expiry: expiry || null 
            });
            alert("Kabul işlemi başarılı.");
            // Formu temizle
            setSelectedLine(null);
            setRecvQty("");
            setLot("");
            setExpiry("");
        } catch (e: any) {
            alert(`Hata: ${e.message}`);
        }
    }

    async function printPalletLabel(line:any){
        const ip = localStorage.getItem("printer_ip") || prompt("Yazıcı IP");
        if(!ip) return;
        const r = await fetch("/api/asn/print-label", {
          method:"POST",
          body: JSON.stringify({
            asnId: asnId, supplier: asn.supplier, sku: line.sku,
            qty: Number(recvQty||0), lot, exp: expiry, printerIp: ip
          })
        });
        const j = await r.json(); if(!j.ok) return alert("Yazdırma hatası");
        alert(`Palet oluşturuldu: ${j.palletId}`);
      }

    return (
        <div className="p-4 space-y-4">
            <h1 className="text-lg font-semibold">ASN ile Mal Kabul: {asn?.id}</h1>
            <div className="space-y-2">
                {lines.map((line: any) => (
                    <div key={line.id} className={`p-2 rounded border ${selectedLine?.id === line.id ? 'border-primary' : 'border-gray-700'}`} onClick={() => setSelectedLine(line)}>
                        <p>SKU: {line.sku}</p>
                        <p>Sipariş: {line.orderedQty}, Gelen: {line.receivedQty || 0}</p>
                    </div>
                ))}
            </div>
            {selectedLine && (
                <div className="p-4 space-y-3 rounded-lg border border-primary">
                    <h2 className="font-semibold">Satır Kabul: {selectedLine.sku}</h2>
                    <input type="number" value={recvQty} onChange={e => setRecvQty(e.target.value)} placeholder="Gelen Miktar" className="w-full px-3 py-2 rounded bg-white/10" />
                    <input value={lot} onChange={e => setLot(e.target.value)} placeholder="LOT Numarası" className="w-full px-3 py-2 rounded bg-white/10" />
                    <input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} placeholder="Son Kullanma Tarihi" className="w-full px-3 py-2 rounded bg-white/10" />
                    <div className="flex gap-2">
                        <button onClick={() => receiveLine(selectedLine)} className="flex-1 py-2 rounded bg-emerald-600">Kabul Et</button>
                        <button onClick={() => printPalletLabel(selectedLine)} className="flex-1 py-2 rounded bg-blue-600">Palet Etiketi</button>
                    </div>
                </div>
            )}
        </div>
    );
}

    
