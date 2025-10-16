"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type CountDoc = {
  id:string; code:string; date:string; status:"open"|"posted"; lines:any[];
};

export default function MobileCountsList() {
  const [items, setItems] = useState<CountDoc[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const q = query(collection(db,"cycle_counts"), orderBy("date","desc"));
    return onSnapshot(q, snap => {
      setItems(snap.docs.map(d => ({ id:d.id, ...(d.data() as any) })));
    });
  }, []);

  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    if (!t) return items;
    return items.filter(x => x.code.toLowerCase().includes(t) || x.status.toLowerCase().includes(t));
  }, [items, filter]);

  const createNew = async () => {
    const code = `CNT-${new Date().toISOString().slice(0,10).replace(/-/g,"")}-${Math.floor(Math.random()*900+100)}`;
    await addDoc(collection(db,"cycle_counts"), {
      code, date: new Date().toISOString().slice(0,10), status:"draft", lines:[]
    });
    alert("Yeni sayım oluşturuldu.");
  };

  return (
    <div className="min-h-[100dvh] bg-black text-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <h1 className="text-xl font-bold">Sayım</h1>
        <button onClick={createNew} className="ml-auto rounded-xl bg-amber-700 px-3 py-2 text-sm">+ Yeni</button>
      </div>

      <input value={filter} onChange={e=>setFilter(e.target.value)}
             placeholder="Ara (kod/durum)" className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-3 text-sm mb-3"/>

      <div className="space-y-2">
        {shown.map(x => (
          <Link key={x.id} href={`/m/counts/${x.id}`}
                className="block rounded-2xl bg-zinc-900 border border-zinc-700 p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">{x.code}</div>
              <div className="text-xs text-white/60">{x.status}</div>
            </div>
            <div className="text-xs text-white/70 mt-1">Tarih: {x.date} • Satır: {x.lines?.length ?? 0}</div>
          </Link>
        ))}
        {!shown.length && <div className="text-center text-white/50 py-10 text-sm">Kayıt yok</div>}
      </div>
    </div>
  );
}
