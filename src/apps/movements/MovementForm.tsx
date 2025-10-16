"use client";
import { useState } from "react";
import { MovementSchema, type MovementInput } from "@/lib/schemas/movement";
import Field from "@/components/forms/Field";
import { enqueueIdem } from "@/lib/offlineQueue";
import { FN_ENQUEUE } from "@/lib/offlineQueueNames";
import { useSessionLite } from "@/lib/auth";

// Placeholder UoM conversion
const toBase = (sku: string, qty: number, uom: string) => ({ value: qty, uom: "EA" });

export default function MovementForm({ kind }: { kind: "RCV" | "ISSUE" | "TRANSFER" }) {
    const { uid } = useSessionLite();
    const [v, setV] = useState<MovementInput>({ kind, sku: "", qty: 0, uom: "EA" });
    const [tried, setTried] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    function set<K extends keyof MovementInput>(k: K) {
        return (x: any) => setV(p => ({ ...p, [k]: x }));
    }

    async function submit() {
        setTried(true);
        setMsg(null);
        const parsed = MovementSchema.safeParse(v);
        if (!parsed.success) {
            setMsg(parsed.error.errors[0]?.message || "Form hatası");
            return;
        }

        const base = toBase(v.sku, Number(v.qty), v.uom || "EA");
        const payload = { ...parsed.data, qty: base.value, uom: base.uom };
        
        const meta = { clientId: uid || "unknown", seq: Date.now() };
        await enqueueIdem(FN_ENQUEUE.movement, payload, meta);
        
        setMsg("Kuyruğa alındı. İnternet gelince işlenecek.");
        setV({ kind, sku: "", qty: 0, uom: "EA" });
        setTried(false);
    }

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
                <Field label="SKU" required placeholder="Örn: P-100245"
                    value={v.sku} onChange={set("sku")} error={!v.sku && tried ? "Zorunlu" : undefined} />
                <Field label="Miktar" required type="number" placeholder="Örn: 12"
                    value={String(v.qty || "")} onChange={(x) => set("qty")(x)} error={!v.qty && tried ? "Zorunlu" : undefined} />
                <Field label="Birim" placeholder="EA / BOX / KG"
                    value={v.uom || ""} onChange={set("uom")} />
                {(kind !== "RCV") && (
                    <Field label="Çıkış Lokasyonu" required={kind !== "RCV"} placeholder="Örn: A01-01"
                        value={v.fromLoc || ""} onChange={set("fromLoc")}
                        error={kind !== "RCV" && !v.fromLoc && tried ? "Zorunlu" : undefined} />
                )}
                {(kind !== "ISSUE") && (
                    <Field label="Giriş Lokasyonu" required={kind !== "ISSUE"} placeholder="Örn: B02-03"
                        value={v.toLoc || ""} onChange={set("toLoc")}
                        error={kind !== "ISSUE" && !v.toLoc && tried ? "Zorunlu" : undefined} />
                )}
                <Field label="Lot" placeholder="Opsiyonel" value={v.lot || ""} onChange={set("lot")} />
            </div>

            <button onClick={submit} className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500">
                Kaydet
            </button>

            {msg && <div className="text-xs text-amber-300">{msg}</div>}
        </div>
    );
}
