
export type Step = { id:string; title:string; target?:string; hint?:string; action?: "scan"|"click"|"fill" };
export type Scenario = { id:string; name:string; steps:Step[]; badge?:string };

export const scenarios:Scenario[] = [
  {
    id: "rcv_basic",
    name: "RCV Temel",
    badge: "rookie_receiver",
    steps: [
      { id:"open_rcv", title:"RCV ekranını aç", target:"#nav-rcv", action:"click" },
      { id:"scan_sku", title:"SKU tara", target:"#btn-scan", action:"scan", hint:"Kamerayı 15–25 cm" },
      { id:"fill_qty", title:"Miktar gir", target:"#field-qty", action:"fill" },
      { id:"submit",  title:"Kaydet", target:"#btn-submit", action:"click" }
    ]
  },
  {
    id: "print_label",
    name: "Etiket Yazdırma",
    badge: "label_cadet",
    steps: [
      { id:"open_label", title:"Etiket tasarımını aç", target:"#nav-labels", action:"click" },
      { id:"preflight", title:"Preflight uyarılarını kontrol et", target:"#panel-preflight" },
      { id:"print",     title:"Yazdır", target:"#btn-print", action:"click" }
    ]
  },
  {
    id: "dispatch_demo",
    name: "Sevkiyat/Manifest Demo",
    badge: "dispatch_trainee",
    steps: [
      { id:"pick_carrier", title:"Taşıyıcı seç", target:"#field-carrier", action:"fill", hint:"Örn: KARGO" },
      { id:"build_manifest", title:"Manifest oluştur", target:"#btn-build-manifest", action:"click" },
      { id:"preview_label", title:"Etiket önizleme", target:"#panel-label-preview" },
      { id:"print", title:"Yazdır", target:"#btn-print", action:"click" }
    ]
  }
];
