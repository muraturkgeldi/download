"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const DESKTOP_PATH = "/"; 

export default function MobileDesktopSwitch(){
  const path = usePathname() || "";
  const onDesktop = path === DESKTOP_PATH || path.startsWith('/d/');
  const href = onDesktop ? "/m/home" : DESKTOP_PATH;
  const label = onDesktop ? "Operasyon Ekranı" : "Masaüstünü Göster";
  return (
    <Link
      href={href}
      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm"
      aria-label={label}
    >
      {label}
    </Link>
  );
}
