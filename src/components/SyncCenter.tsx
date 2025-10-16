"use client";
import { useEffect, useState } from "react";
import { flush, pendingCount } from "@/lib/offlineQueue";
import { get, keys } from "idb-keyval";

type Job = { id: string; fn: string; payload: any, retries: number, created: number };
const STORE_PREFIX = "wms_offq_";

function load(): Promise<Job[]> {
  return new Promise(async (resolve) => {
    const jobs: Job[] = [];
    if (typeof window === 'undefined') {
      resolve(jobs);
      return;
    }
    try {
      const allKeys = await keys();
      for (const k of allKeys) {
        if (typeof k === 'string' && k.startsWith(STORE_PREFIX)) {
          const job = await get(k);
          if (job) jobs.push(job);
        }
      }
    } catch (e) {
        console.error("Failed to load jobs from IndexedDB", e);
    }
    resolve(jobs);
  });
}


export default function SyncCenter() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [online, setOnline] = useState<boolean>(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    
    if (typeof window !== "undefined") {
      setOnline(navigator.onLine);
      window.addEventListener("online", on);
      window.addEventListener("offline", off);
    }

    const t = setInterval(async ()=> setJobs(await load()), 1000);
    return () => { 
      if (typeof window !== "undefined") {
        window.removeEventListener("online", on); 
        window.removeEventListener("offline", off); 
      }
      clearInterval(t); 
    };
  }, []);

  const doFlush = async () => {
    setBusy(true);
    await flush();
    setJobs(await load());
    setBusy(false);
  };

  return (
    <div className="rounded-2xl border border-white/10 p-3 text-sm">
      <div className="flex items-center gap-2 mb-2">
        <div className="font-medium">Senkronizasyon</div>
        <span className={`ml-auto text-xs ${online?"text-emerald-400":"text-rose-400"}`}>
          {online ? "Çevrimiçi" : "Çevrimdışı"}
        </span>
        <button onClick={doFlush} disabled={busy || !online}
          className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-50">
          {busy ? "Gönderiliyor…" : "Şimdi Senkronize Et"}
        </button>
      </div>
      <div className="text-xs text-white/60 mb-1">Bekleyen işler: {jobs.length}</div>
      <div className="max-h-40 overflow-auto text-xs">
        {jobs.map(j => (
          <div key={j.id} className="border-t border-white/10 py-1">
            <div><b>{j.fn}</b> — {j.id}</div>
            <div className="text-white/50 truncate">{JSON.stringify(j.payload)}</div>
          </div>
        ))}
        {!jobs.length && <div className="text-white/50">Kuyruk boş</div>}
      </div>
    </div>
  );
}
