"use client";
import Link from "next/link";

type Btn = { href: string; label: string; emoji?: string; variant?: "left"|"right" };
export default function DualButtonsRow({ left, right }: { left: Btn; right: Btn }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Link
        href={left.href}
        className="h-20 rounded-2xl px-4 py-3 text-white font-medium
                   bg-gradient-to-br from-indigo-600 to-blue-600
                   active:scale-[.99] flex items-center justify-center gap-2"
        aria-label={left.label}
      >
        <span className="text-xl">{left.emoji ?? "🖥️"}</span>
        <span className="text-sm">{left.label}</span>
      </Link>

      <Link
        href={right.href}
        className="h-20 rounded-2xl px-4 py-3 text-white font-medium
                   bg-gradient-to-br from-emerald-600 to-teal-600
                   active:scale-[.99] flex items-center justify-center gap-2"
        aria-label={right.label}
      >
        <span className="text-xl">{right.emoji ?? "📦"}</span>
        <span className="text-sm">{right.label}</span>
      </Link>
    </div>
  );
}
