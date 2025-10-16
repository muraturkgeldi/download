"use client";
import MovementForm from "@/apps/movements/MovementForm";

export default function TransferPage() {
    return (
        <div className="p-4">
            <h1 className="text-lg font-semibold mb-4">Stok Transferi</h1>
            <MovementForm kind="TRANSFER" />
        </div>
    );
}
