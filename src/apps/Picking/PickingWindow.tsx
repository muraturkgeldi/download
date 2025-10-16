"use client";
import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { postMovement } from "@/lib/stock";
import { compareLoc } from "@/lib/locationOrder";
import { optimizeRoute } from "@/lib/route";
import { getBalanceOnce } from "@/lib/stock";
import { mergeSameLocationTasks } from "@/lib/mergeTasks";
import { createRouteDoc } from "@/lib/routes";
import QRCode from "qrcode";
import { can } from "@/lib/roles";
import { useAppStore } from "@/hooks/useAppStore";

type PickTask = {
  id?: string;
  code: string;          // PK-...
  reqCode: string;       // REQ-...
  sku: string;
  desc: string;
  qty: number;
  from: string;          // fromLoc (kaynak)
  status: "pending" | "in_progress" | "done";
  date: string;
  assignedTo?: string;
  parentId?: string;
};

export default function PickingWindow() {
  const role = useAppStore(s => s.session.role);
  const [tasks, setTasks] = useState<PickTask[]>([]);
  const [filter, setFilter] = useState("");
  const [approvedReqs, setApprovedReqs] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState<{uid:string; name:string}[]>([
    { uid:"u1", name:"Ahmet" }, { uid:"u2", name:"Ayşe" }, { uid:"u3", name:"Mehmet" }
  ]);

  const allowAssign = can(role ?? undefined, "picking_tasks", "assign_task");
  const allowOptimize = can(role ?? undefined, "picking_tasks", "optimize_route");

  useEffect(() => {
    const q = query(collection(db, "picking_tasks"), orderBy("date","desc"));
    const off = onSnapshot(q, (snap)=> {
        const tasksWithBalance = snap.docs.map(d=>({ id:d.id, ...(d.data() as any) }));
        
        (async () => {
            const arr = await Promise.all(tasksWithBalance.map(async r => ({
              ...r, balance: await getBalanceOnce(r.sku, r.from||undefined)
            })));
            setTasks(arr as any);
        })();
    });
    return ()=>off();
  }, []);

  useEffect(() => {
    getDocs(query(collection(db,"requests"), where("status","==","approved"))).then(snap=>{
      setApprovedReqs(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    });
  }, []);

  const shown = useMemo(()=>{
    const t = filter.trim().toLowerCase();
    if (!t) return tasks;
    return tasks.filter(x => x.code.toLowerCase().includes(t) || x.sku.toLowerCase().includes(t) || x.status.toLowerCase().includes(t));
  }, [tasks, filter]);

  const generateFromRequest = async (reqId: string) => {
    const req = approvedReqs.find(r=>r.id===reqId);
    if (!req) return;
    const lines = req.lines || [];
    setBusy(true);
    try {
      for (const l of lines) {
        const payload: PickTask = {
          code: `PK-${Date.now()}-${Math.floor(Math.random()*1000)}`,
          reqCode: req.code,
          sku: l.sku,
          desc: l.desc,
          qty: Number(l.qty)||0,
          from: l.fromLoc || "",
          status: "pending",
          date: new Date().toISOString().slice(0,10),
        };
        await addDoc(collection(db,"picking_tasks"), payload);
      }
      alert(`${req.code} için ${lines.length} toplama görevi oluşturuldu.`);
    } catch(e) {
      console.error(e);
      alert("Görev oluşturma hatası!");
    } finally { setBusy(false); }
  };

  const setStatus = async (t: PickTask, s: PickTask["status"]) => {
    if (!t.id) return;
    await updateDoc(doc(db,"picking_tasks",t.id), { status: s });
    if (s === "done") {
      // Ledger'a stok çıkışı (-)
      await postMovement({
        sku: t.sku,
        qty: -Math.abs(Number(t.qty)||0),
        loc: t.from || undefined,
        source: "picking",
        ref: t.code,
      });
    }
  };

  const del = async (t: PickTask) => {
    if (!t.id) return;
    if (!confirm(`${t.code} silinsin mi?`)) return;
    await deleteDoc(doc(db,"picking_tasks",t.id));
  };
  
  async function autoAssign() {
    // pending görevleri lokasyon sırasına göre sırala, ring dağıt
    const pend = tasks.filter(t => t.status==="pending").sort((a,b)=>compareLoc(a.from, b.from));
    const updates: Array<Promise<any>> = [];
    for (let i=0; i<pend.length; i++) {
      const u = users[i % users.length];
      if (pend[i].id) {
        updates.push(updateDoc(doc(db,"picking_tasks",pend[i].id!), { assignedTo: u.uid }));
      }
    }
    await Promise.all(updates);
    alert("Görevler otomatik dağıtıldı.");
  }
  
  async function optimizePendingOrder() {
    const pend = tasks.filter(t=>t.status==="pending");
    if (!pend.length) return alert("Pending görev yok.");
    const nodes = pend.map(p=>({ id: p.id!, loc: p.from }));
    const ordered = optimizeRoute(nodes);
    // sırayı “priority” alanı olarak yazalım
    for (let i=0;i<ordered.length;i++){
      await updateDoc(doc(db,"picking_tasks", ordered[i].id), { priority: i+1 });
    }
    alert("Rota optimize edildi. Öncelik alanı güncellendi.");
  }

  async function shareRoute() {
    const pend = tasks.filter(t=>t.status==="pending").sort((a,b)=>((a as any).priority ?? 999) - ((b as any).priority ?? 999));
    if (!pend.length) return alert("Rota için pending görev yok");
    const routeId = await createRouteDoc({ title: `Picking-${new Date().toISOString().slice(0,10)}`, taskIds: pend.map(x=>x.id!), type:"picking" });
    const url = `${location.origin}/m/route/${routeId}`;
    const png = await QRCode.toDataURL(url, { margin: 1, width: 320 });
    const w = window.open("", "_blank", "width=360,height=420");
    if (w) {
      w.document.write(`<title>Rota Paylaş</title><img src="${png}" style="width:320px;display:block;margin:12px auto"/><div style="text-align:center">${url}</div>`);
    } else {
      alert(url);
    }
  }

  return (
    <div className="w-full h-full flex">
      {/* Sol: liste */}
      <div className="w-[60%] border-r border-white/10 p-3 overflow-auto text-sm">
        <div className="mb-2 flex gap-2">
          <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Ara (kod/sku/durum)"
                 className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1" />
          <button onClick={autoAssign}  disabled={!allowAssign} className={`px-2 py-1 rounded ${allowAssign ? "bg-white/10 hover:bg-white/20" : "bg-white/5 opacity-50"}`}>Oto-Ata</button>
          <button onClick={optimizePendingOrder} disabled={!allowOptimize} className={`px-2 py-1 rounded ${allowOptimize ? "bg-white/10 hover:bg-white/20" : "bg-white/5 opacity-50"}`}>Rota Optimize</button>
          <button onClick={shareRoute} className="px-2 py-1 rounded bg-white/10 hover:bg-white/20">Rota Paylaş (QR)</button>
           <button
            onClick={() => mergeSameLocationTasks("picking_tasks")}
            className="px-2 py-1 bg-white/10 rounded hover:bg-white/20"
            >
            Aynı Lokasyonları Birleştir
            </button>
        </div>
        <table className="w-full border-collapse">
          <thead className="text-left text-white/70">
            <tr className="[&>th]:py-2 [&>th]:pr-2"><th>Kod</th><th>SKU</th><th>Miktar</th><th>Durum</th><th>Atanan</th><th>Öncelik</th><th>Stok</th><th>Kalan</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map(row=>(
              <tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
                <td className="py-2 pr-2">{row.code}</td>
                <td className="pr-2">{row.sku}</td>
                <td className="pr-2">{row.qty}</td>
                <td className="pr-2">{row.status}</td>
                <td className="pr-2">{users.find(u => u.uid === row.assignedTo)?.name ?? row.assignedTo ?? '-'}</td>
                <td className="pr-2">{(row as any).priority ?? "-"}</td>
                <td className="pr-2">
                  {row.qty > 0 && (row as any).balance !== undefined ? (
                    (row as any).balance < row.qty
                      ? <span className="px-2 py-0.5 rounded bg-rose-600/30 text-rose-300 text-xs">Yetersiz ({(row as any).balance})</span>
                      : <span className="px-2 py-0.5 rounded bg-emerald-600/30 text-emerald-300 text-xs">OK</span>
                  ) : null}
                </td>
                <td className="pr-2 text-xs text-white/60">{row.parentId ? `← ${row.parentId.slice(0,6)}` : "-"}</td>
                <td className="pr-2 text-right">
                  <button onClick={()=>setStatus(row,"in_progress")} className="px-2 py-1 bg-blue-600 hover:bg-blue-500 rounded mr-2">⏳</button>
                  <button onClick={()=>setStatus(row,"done")}        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 rounded mr-2">✅</button>
                  <button onClick={()=>del(row)}                     className="px-2 py-1 bg-rose-600 hover:bg-rose-500 rounded">✕</button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={9} className="text-center text-white/60 py-6">Görev yok</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Sağ: üretim */}
      <div className="w-[40%] p-3 text-sm overflow-auto">
        <div className="font-medium mb-2">Onaylı Talepten Görev Üret</div>
        <select onChange={e=>generateFromRequest(e.target.value)} disabled={busy}
                className="w-full bg-white/5 border border-white/10 rounded px-2 py-2 mb-3">
          <option value="">— Onaylı Talep Seç —</option>
          {approvedReqs.map(r=>(
            <option key={r.id} value={r.id}>{r.code} — {r.customer}</option>
          ))}
        </select>
        <div className="text-xs text-white/60">Seçilen talepteki tüm satırlar için toplama görevleri oluşturulur.</div>
      </div>
    </div>
  );
}
