export default function PickDoc(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-3 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Pick Runner & Rota</h2>
      <p>Rota optimizasyonu TSP (nearest-neighbor + 2-opt) ile yapılır.</p>
      <ul className="list-disc pl-6 space-y-1">
        <li>“Sadece Bana” seçeneği kişisel görevleri gösterir.</li>
        <li>Yakınlık uyarısı açıkken sıradaki satıra yaklaşınca bildirim gelir.</li>
        <li>Doğrulama sonrası “Tamamla”.</li>
      </ul>
    </div>
  );
}
