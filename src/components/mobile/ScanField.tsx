"use client";
import { useEffect, useRef } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
};

export default function ScanField({ label, value, onChange, onSubmit, placeholder }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => ref.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-1">
      <label className="text-sm text-gray-300">{label}</label>
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
        inputMode="text"
        className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-3 text-lg tracking-widest"
        placeholder={placeholder ?? "Barkod/SKU okut"}
        autoCapitalize="off"
        autoCorrect="off"
      />
    </div>
  );
}
