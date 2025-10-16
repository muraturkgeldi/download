"use client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function IssuesPage() {
    const [rows, setRows] = useState<any[]>([]);
    useEffect(() => onSnapshot(query(collection(db, "issues"), orderBy("at", "desc")),
        s => setRows(s.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
    ), []);

    return (
        <div className="p-4 text-sm space-y-3">
            <div className="text-lg font-semibold">Hata Raporları</div>
            <div className="rounded-2xl border border-white/10 overflow-hidden">
                <table className="w-full text-xs">
                    <thead className="bg-white/5">
                        <tr>
                            <th className="px-2 py-1 text-left">Tarih</th>
                            <th>Tip</th>
                            <th>Referans</th>
                            <th>Mesaj</th>
                            <th>Medya</th>
                            <th>Durum</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(r => (
                            <tr key={r.id} className="border-t border-white/10">
                                <td className="px-2 py-1">{new Date(r.at).toLocaleString()}</td>
                                <td className="text-center">{r.type}</td>
                                <td className="text-center font-mono text-xs">{r.ref}</td>
                                <td>{r.msg}</td>
                                <td>
                                    {(r.media || []).map((m: any, i: number) => (
                                        <a key={i} href={m.url} target="_blank" rel="noreferrer" className="underline text-blue-400 mr-2">
                                            {m.kind}
                                        </a>
                                    ))}
                                </td>
                                <td className="text-center">{r.status}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
