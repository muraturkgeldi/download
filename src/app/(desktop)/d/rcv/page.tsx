"use client";
import MovementForm from "@/apps/movements/MovementForm";

export default function RcvPage() {
    return (
        <div className="p-4">
            <h1 className="text-lg font-semibold mb-4">Mal Kabul (RCV)</h1>
            <MovementForm kind="RCV" />
        </div>
    );
}
