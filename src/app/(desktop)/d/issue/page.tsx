"use client";
import MovementForm from "@/apps/movements/MovementForm";

export default function IssuePage() {
    return (
        <div className="p-4">
            <h1 className="text-lg font-semibold mb-4">Üretim Sarf (ISSUE)</h1>
            <MovementForm kind="ISSUE" />
        </div>
    );
}
