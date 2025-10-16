import Link from "next/link";

export default function DHome(){
  return <div className="p-4 space-y-2">
    <Link className="inline-block px-4 py-2 rounded bg-emerald-600 text-white" href="/desktop-simulator">Masaüstü Simülatörü</Link>
    <Link className="inline-block px-4 py-2 rounded bg-amber-700 text-white" href="/d/reports">Raporlar</Link>
  </div>;
}
