export default function PutawayDoc(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-3 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Putaway Runner</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>Görev kartını takip et (From→To).</li>
        <li>LOC→SKU okutma zorunlu.</li>
        <li>Doğrulama sonrası “Tamamla”.</li>
      </ul>
      <video className="rounded-xl border border-white/10" controls preload="metadata" src="/docs/putaway-flow.mp4" />
    </div>
  );
}
