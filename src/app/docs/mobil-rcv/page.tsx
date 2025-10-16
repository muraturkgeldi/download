export default function MobilRcv(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Mobil — RCV (Alım)</h2>
      <ol className="list-decimal pl-6 space-y-1">
        <li>“Tara” ile ASN/ürün okut.</li>
        <li>Miktarı gir.</li>
        <li>Kaydet — offline ise kuyruklanır.</li>
      </ol>
      <img src="/docs/rcv-scan.gif" alt="RCV tarama" className="rounded-xl border border-white/10" />
    </div>
  );
}
