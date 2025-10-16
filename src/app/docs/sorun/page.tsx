export default function SorunDoc(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-3 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Sorun Giderme</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li><b>Argox baskı yok:</b> IP/port doğru mu? PPLB→PPLA→TSPL sırayla deneyin. Bridge çalışıyor mu?</li>
        <li><b>HP baskı yok:</b> IPP URL ve CUPS kuyruğu kontrol.</li>
        <li><b>Manifest 409:</b> EOD onayları tamamlandı mı?</li>
        <li><b>Offline işlemler gelmedi:</b> Ağ geri geldi mi? “Flush” tetikleyin ya da sayfayı yenileyin.</li>
      </ul>
    </div>
  );
}
