export default function ShipDoc(){
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-3 text-sm bg-background text-foreground min-h-screen">
      <h2 className="text-xl font-semibold">Sevkiyat & Etiketler</h2>
      <h3 className="font-semibold">Taşıma Modları</h3>
      <ul className="list-disc pl-6 space-y-1">
        <li><b>INTERNAL:</b> Fatura/ID + Alıcı + SKU×Qty + QR/GS1 + Parça.</li>
        <li><b>CONTAINER:</b> Parsiyel/FCL + Container/Seal + QR. “Load List PDF” HP’ye gider.</li>
        <li><b>COURIER:</b> Kargo şirketi kendi barkodunu basar; biz büyük font “Ad + 1/N” etiketi ve “Courier Notice PDF” üretiriz.</li>
      </ul>
      <p className="text-xs opacity-70">EOD kapalıyken manifest/etiket engellenir (409).</p>
    </div>
  );
}
