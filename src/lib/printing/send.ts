import { buildMultiPartLabel } from "@/lib/printing/buildLabel";

export async function sendTSPL(raw:string, printer:any){
  if (printer.connection?.type==="ip"){
    await fetch("/api/print/raw", { method:"POST", body: JSON.stringify({ raw, host: printer.connection.host, port: printer.connection.port }), headers:{ "Content-Type":"application/json" }});
    return;
  }
  if (printer.connection?.type==="webusb"){
    // Basit WebUSB: vendor/product id’lere göre filtre gerekir (kısa)
    // Burada iskelet: gerçek cihaz iletişimi projede mevcutsa buna köprüle
    // await navigator.usb.requestDevice({ filters:[{ vendorId: 0x163A /* Argox örnek */ }] });
    throw new Error("WebUSB bağlama iskeleti — cihaz ID'leri eklenmeli");
  }
  throw new Error("Desteklenmeyen bağlantı");
}

export async function printMultiPart(printer:any, shipment:any, tpl: string){
  for(let i=1;i<=shipment.pieces;i++){
    const raw = buildMultiPartLabel(tpl, {
      consignee: shipment.consignee,
      shipmentId: shipment.id,
      total: shipment.pieces,
      index: i,
    });
    await sendTSPL(raw, printer);
  }
}
