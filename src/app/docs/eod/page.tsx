export default function EodDoc(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-3 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Gün Sonu (EOD) & Cycle Count</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>EOD: Lead + Manager onayı gerekir; kapandıktan sonra manifest serbest.</li>
        <li>CC: Çift sayım, tolerans (%1), çift onay, (opsiyon) mühür.</li>
      </ul>
    </div>
  );
}
