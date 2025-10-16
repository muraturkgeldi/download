"use client";
import DualButtonsRow from "@/components/DualButtonsRow";
import MobileDesktopSwitch from "@/components/MobileDesktopSwitch";

export default function MHome() {
  return (
    <div className="min-h-[100dvh] bg-black text-white p-4 space-y-4">
      {/* Üst başlık (çok sade) */}
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">Mobil Operasyon</div>
         <MobileDesktopSwitch />
      </div>

      {/* İstediğin: tek satırda iki RENKLİ düğme */}
      <DualButtonsRow
        left={{ href: "/m/stock", label: "SKU Sorgula", emoji: "🔎" }}
        right={{ href: "/m/inbound", label: "Stok Giriş", emoji: "⬆️" }}
      />

      {/* İstersen ikinci satır (opsiyonel); kaldırabilirsin */}
      <DualButtonsRow
        left={{ href: "/m/outbound", label: "Stok Çıkış", emoji: "⬇️" }}
        right={{ href: "/m/scan", label: "Barkod Tara", emoji: "📷" }}
      />
    </div>
  );
}
