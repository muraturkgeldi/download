"use client";
import { useEffect, useMemo, useState } from "react";
import {
  addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, updateDoc, where
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { postMovement } from "@/lib/stock";
import { compareLoc } from "@/lib/locationOrder";
import { mergeSameLocationTasks } from "@/lib/mergeTasks";

type Task = {
  id?: string;
  code: string;              // örn: PW-2025-001
  receiveCode: string;       // GR-2025-001
  sku: string;
  desc: string;
  qty: number;
  from: string;              // Mal Kabul / Giriş Alanı
  to: string;                // Hedef Lokasyon
  status: "pending" | "in_progress" | "done";
  assignedTo?: string;
  date: string;
};

export default function PutawayWindow() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState("");
  const [receivings, setReceivings] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState<{uid:string; name:string}[]>([
    { uid:"u1", name:"Ahmet" }, { uid:"u2", name:"Ayşe" }, { uid:"u3", name:"Mehmet" }
  ]);


  // Dinleyiciler
  useEffect(() => {
    const q = query(collection(db, "putaway_tasks"), orderBy("date","desc"));
    const off = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    });
    return ()=>off();
  }, []);

  // Tamamlanan Mal Kabul kayıtlarını ve lokasyonları çek
  useEffect(() => {
    getDocs(query(collection(db,"receivings"), where("status","==","completed"))).then(snap=>{
      setReceivings(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    });
    getDocs(collection(db,"locations")).then(snap=>{
      setLocations(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    });
  }, []);

  const shown = useMemo(()=>{
    const t = filter.trim().toLowerCase();
    if (!t) return tasks;
    return tasks.filter(x =>
      x.code.toLowerCase().includes(t) ||
      x.sku.toLowerCase().includes(t) ||
      x.status.toLowerCase().includes(t)
    );
  }, [tasks, filter]);

  const generateTasks = async (recId: string) => {
    const rec = receivings.find(r=>r.id===recId);
    if (!rec) return alert("Kabul bulunamadı.");
    const lines = rec.lines || [];
    setBusy(true);
    try {
      for (const l of lines) {
        const payload: Task = {
          code: `PW-${Date.now()}`,
          receiveCode: rec.code,
          sku: l.sku,
          desc: l.desc,
          qty: l.receivedQty,
          from: "KABUL_ALANI",
          to: l.location ?? "",
          status: "pending",
          date: new Date().toISOString().slice(0,10),
        };
        await addDoc(collection(db,"putaway_tasks"), payload);
      }
      alert(`${rec.code} için ${lines.length} görev oluşturuldu.`);
    } catch(e) {
      console.error(e);
      alert("Görev oluşturma hatası!");
    } finally { setBusy(false); }
  };

  const updateStatus = async (task: Task, status: Task["status"]) => {
    if (!task.id) return;
    await updateDoc(doc(db, "putaway_tasks", task.id), { status });
  
    // Sadece tamamlanınca ledger'a yaz
    if (status === "done") {
      await postMovement({
        sku: task.sku,
        qty: Number(task.qty) || 0,   // giriş (+)
        loc: task.to || undefined,
        source: "putaway",
        ref: task.code,
      });
    }
  };

  const del = async (task: Task) => {
    if (!task.id) return;
    if (!confirm(`${task.code} silinsin mi?`)) return;
    await deleteDoc(doc(db,"putaway_tasks",task.id));
  };

  async function autoAssign() {
    const pend = tasks.filter(t => t.status==="pending").sort((a,b)=>compareLoc(a.to, b.to));
    const updates: Array<Promise<any>> = [];
    for (let i=0; i<pend.length; i++) {
      const u = users[i % users.length];
      if(pend[i].id) {
        updates.push(updateDoc(doc(db,"putaway_tasks",pend[i].id!), { assignedTo: u.uid }));
      }
    }
    await Promise.all(updates);
    alert("Görevler otomatik dağıtıldı.");
  }

  return (
    <div className="w-full h-full flex">
      {/* Sol: Liste */}
      <div className="w-[60%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input
            value={filter}
            onChange={e=>setFilter(e.target.value)}
            placeholder="Ara (kod / sku / durum)"
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1"
          />
          <button onClick={autoAssign} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20">Oto-Ata</button>
           <button
            onClick={() => mergeSameLocationTasks("putaway_tasks")}
            className="px-2 py-1 bg-white/10 rounded hover:bg-white/20"
            >
            Aynı Lokasyonları Birleştir
            </button>
        </div>

        <table className="w-full border-collapse">
          <thead className="text-left text-white/70">
            <tr className="[&>th]:py-2 [&>th]:pr-2">
              <th>Kod</th><th>SKU</th><th>Miktar</th><th>Hedef</th><th>Durum</th><th>Atanan</th><th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map(row=>(
              <tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{row.code}</td>
                <td className="pr-2">{row.sku}</td>
                <td className="pr-2">{row.qty}</td>
                <td className="pr-2">{row.to}</td>
                <td className="pr-2">{row.status}</td>
                <td className="pr-2">{users.find(u => u.uid === row.assignedTo)?.name ?? row.assignedTo ?? '-'}</td>
                <td className="pr-2 text-right">
                  <button onClick={()=>updateStatus(row,"in_progress")}
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 rounded mr-2">⏳</button>
                  <button onClick={()=>updateStatus(row,"done")}
                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 rounded mr-2">✅</button>
                  <button onClick={()=>del(row)}
                    className="px-2 py-1 bg-rose-600 hover:bg-rose-500 rounded">✕</button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr><td colSpan={7} className="text-center text-white/60 py-6">Görev yok</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Sağ: Yeni Görev Oluştur */}
      <div className="w-[40%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">Yeni Görev Üret</div>
        <label className="text-xs text-white/60">Tamamlanan Mal Kabul Seç</label>
        <select
          onChange={e=>generateTasks(e.target.value)}
          disabled={busy}
          className="w-full bg-white/5 border border-white/10 rounded px-2 py-2 mb-4">
          <option value="">— Seçiniz —</option>
          {receivings.map(r=>(
            <option key={r.id} value={r.id}>{r.code} — {r.supplierName}</option>
          ))}
        </select>

        <div className="text-xs text-white/60">
          Her satır için otomatik olarak “yerleştirme görevi” üretilecektir.
        </div>
      </div>
    </div>
  );
}
