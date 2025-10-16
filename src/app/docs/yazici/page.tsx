export default function YaziciDoc(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-3 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Yazıcılar (Argox / HP)</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>Argox (OS-214 Plus): PPLB/PPLA/TSPL — Ayarlar→Yazıcılar’dan dil/host/port değiştirin.</li>
        <li>HP (evrak): IPP A4 — PDF tabanlı baskı.</li>
        <li>Test: /d/labels sayfasından “Test Yazdır”.</li>
      </ul>
    </div>
  );
}
