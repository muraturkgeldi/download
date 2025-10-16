"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import Link from "next/link";
import { app } from "@/lib/firebase/config";


export default function ASNListPage() {
    const [rows, setRows] = useState<any[]>([]);
    useEffect(() => onSnapshot(query(collection(db, "asn"), orderBy("createdAt", "desc")),
        s => setRows(s.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
    ), []);

    async function closeAndPA(row: any) {
        const call = httpsCallable(getFunctions(app), "closeASNAndGeneratePutaway");
        try {
            const r: any = await call({ asnId: row.id, rcvLoc: "RCV" });
            alert(`ASN kapandı. Putaway görevleri: ${r.data.created}`);
        } catch (e: any) {
            alert(`Hata: ${e.message}`);
        }
    }

    return (
        <div className="p-3 text-sm space-y-3">
            <div className="flex items-center justify-between">
                <div className="text-lg font-semibold">Gelen Sevkiyat Bildirimleri (ASN)</div>
                <Link href="/d/asn/import" className="px-3 py-2 rounded bg-emerald-600">
                    Yeni ASN İçe Aktar (CSV)
                </Link>
            </div>
            <div className="rounded-2xl border border-white/10 overflow-hidden">
                <table className="w-full text-xs">
                    <thead className="bg-white/5">
                        <tr>
                            <th className="px-2 py-1 text-left">ID</th>
                            <th>Tedarikçi</th>
                            <th>Durum</th>
                            <th>Tarih</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(r => (
                            <tr key={r.id} className="border-t border-white/10">
                                <td className="px-2 py-1 font-mono">{r.id}</td>
                                <td>{r.supplier || "-"}</td>
                                <td className="text-center">{r.status}</td>
                                <td className="text-center">{r.createdAt?.toDate?.().toLocaleDateString() || "-"}</td>
                                <td className="px-2 py-1 text-right">
                                    {r.status === "open" &&
                                        <button onClick={() => closeAndPA(r)} className="px-2 py-1 rounded bg-emerald-600">Kapat + Putaway</button>
                                    }
                                </td>
                            </tr>
                        ))}
                        {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-white/60">ASN yok</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
}