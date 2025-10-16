'use client';
import dynamic from 'next/dynamic';
import React from 'react';

export type AppDef = {
  id: string;
  title: string;
  icon?: string; // public ikon yolu ya da emoji
  allowRoles?: Array<'admin' | 'user' | 'supervisor' | 'operator' | 'auditor' | 'viewer'>;
  lazy: React.ComponentType<any>;
};

const LogWindow = dynamic(() => import('@/apps/Logs/LogWindow'), {
  ssr: false,
});
const TasksWindow = dynamic(() => import('@/apps/Tasks/TasksWindow'), {
  ssr: false,
});
const DocsWindow = dynamic(() => import('@/apps/Docs/DocsWindow'), {
  ssr: false,
});
const SettingsWin = dynamic(() => import('@/app/(desktop)/d/settings/page'), {
  ssr: false,
});
const LocationsWindow = dynamic(() => import("@/apps/Locations/LocationsWindow"), { ssr: false });
const SuppliersWindow = dynamic(() => import("@/apps/Suppliers/SuppliersWindow"), { ssr: false });
const PurchaseOrdersWindow = dynamic(() => import("@/apps/PurchaseOrders/PurchaseOrdersWindow"), { ssr: false });
const PutawayWindow = dynamic(() => import("@/apps/Putaway/PutawayWindow"), { ssr: false });
const InventoryWindow = dynamic(() => import("@/apps/Inventory/InventoryWindow"), { ssr: false });
const RequestsWindow = dynamic(() => import("@/apps/Requests/RequestsWindow"), { ssr: false });
const PickingWindow  = dynamic(() => import("@/apps/Picking/PickingWindow"), { ssr: false });
const ShipmentsWindow = dynamic(() => import("@/apps/Shipments/ShipmentsWindow"), { ssr: false });
const CycleCountWindow = dynamic(() => import("@/apps/CycleCount/CycleCountWindow"), { ssr: false });
const ProductsWindow     = dynamic(() => import("@/apps/Products/ProductsWindow"), { ssr: false });
const ImportExportWindow = dynamic(() => import("@/app/(desktop)/d/import-export/page"), { ssr: false });
const LabelsWindow = dynamic(() => import("@/apps/Labels/LabelsWindow"), { ssr: false });
const OpsDashboard = dynamic(() => import("@/apps/Dashboard/OpsDashboard"), { ssr: false });
const TaskWizard = dynamic(() => import("@/apps/TaskWizard/TaskWizard"), { ssr:false });
const AuditWindow = dynamic(() => import('@/app/(desktop)/d/audit/page'), { ssr:false });
const ReceivingWindow = dynamic(()=>import("@/apps/Receiving/ReceivingWindow"),{ssr:false});
const SeederWindow = dynamic(()=>import("@/apps/Seeder/SeederWindow"),{ssr:false});
const ReportsWindow = dynamic(()=>import("@/apps/Reports/ReportsWindow"),{ssr:false});
const SlottingWindow = dynamic(() => import("@/apps/Slotting/SlottingWindow"), { ssr: false });
const WaveBuilder = dynamic(() => import("@/apps/Waves/WaveBuilder"), { ssr: false });
const ExceptionsWindow = dynamic(() => import("@/apps/Exceptions/ExceptionsWindow"), { ssr: false });
const Wallboard = dynamic(() => import("@/apps/Wallboard/Wallboard"), { ssr: false });
const ProductApprovals = dynamic(()=>import("@/apps/ProductApprovals/ProductApprovals"),{ssr:false});
const UserRoles = dynamic(() => import('@/apps/Admin/UserRoles'), { ssr: false });
const MRBoard = dynamic(() => import('@/apps/MR/MRBoard'), { ssr: false });
const RoutingEditor = dynamic(() => import('@/apps/WO/RoutingEditor'), { ssr: false });
const WONew = dynamic(() => import('@/app/(desktop)/d/wo/new/page'), { ssr: false });
const ReplenishmentConsole = dynamic(() => import('@/app/(desktop)/d/replenishment/page'), { ssr: false });
const SlottingRulesEditor = dynamic(() => import('@/app/(desktop)/d/slotting/page'), { ssr: false });
const ASNImport = dynamic(() => import('@/app/(desktop)/d/asn/import/page'), { ssr: false });

export const APP_REGISTRY: AppDef[] = [
  {
    id: 'logs',
    title: 'Loglar',
    icon: '🩺',
    allowRoles: ['admin'],
    lazy: LogWindow,
  },
  {
    id: 'tasks',
    title: 'Görevler',
    icon: '🗂️',
    allowRoles: ['admin', 'user', 'operator', 'supervisor'],
    lazy: TasksWindow,
  },
  {
    id: 'docs',
    title: 'Belgeler',
    icon: '📁',
    allowRoles: ['admin', 'user', 'operator', 'supervisor'],
    lazy: DocsWindow,
  },
  {
    id: 'settings',
    title: 'Ayarlar',
    icon: '⚙️',
    allowRoles: ['admin', 'user', 'operator', 'supervisor'],
    lazy: SettingsWin,
  },
  { id: "locations", title: "Lokasyonlar", icon: "📦", allowRoles: ["admin","supervisor"], lazy: LocationsWindow },
  { id: "suppliers", title: "Tedarikçiler", icon: "🏭", allowRoles: ["admin","supervisor"], lazy: SuppliersWindow },
  { id: "po", title: "Satın Alma Siparişleri", icon: "📑", allowRoles: ["admin","supervisor"], lazy: PurchaseOrdersWindow },
  { id: "putaway", title: "Yerleştirme Görevleri", icon: "🚚", allowRoles: ["admin","supervisor", "operator"], lazy: PutawayWindow },
  { id: "inventory", title: "Stoklar", icon: "📊", allowRoles: ["admin","supervisor", "viewer"], lazy: InventoryWindow },
  { id: "requests", title: "Depo Talepleri", icon: "📤", allowRoles: ["admin","supervisor"], lazy: RequestsWindow },
  { id: "picking",  title: "Toplama Görevleri", icon: "🧺", allowRoles: ["admin","supervisor", "operator"], lazy: PickingWindow },
  { id: "shipments", title: "Sevkiyatlar", icon: "🚛", allowRoles: ["admin","supervisor"], lazy: ShipmentsWindow },
  { id: "cyclecount", title: "Sayım", icon: "📋", allowRoles: ["admin","supervisor", "operator"], lazy: CycleCountWindow },
  { id: "products",     title: "Ürünler",          icon: "🏷️", allowRoles: ["admin","supervisor"], lazy: ProductsWindow },
  { id: "importexport", title: "İçe/Dışa Aktarım", icon: "⤵️⤴️", allowRoles: ["admin"],      lazy: ImportExportWindow },
  { id: "labels", title: "Etiket/QR", icon: "🏷️", allowRoles: ["admin","supervisor"], lazy: LabelsWindow },
  { id: "opsdash", title: "Operasyon Panosu", icon: "📈", allowRoles: ["admin","supervisor", "viewer"], lazy: OpsDashboard },
  { id:"taskwizard", title:"Görev Sihirbazı", icon:"🧙‍♂️", allowRoles:["admin","supervisor"], lazy:TaskWizard },
  { id:"audit", title:"Audit Trail", icon:"🧾", allowRoles:["admin","supervisor", "auditor"], lazy:AuditWindow },
  { id:"receiving", title:"Receiving", icon:"📦", allowRoles:["admin","supervisor", "operator"], lazy:ReceivingWindow },
  { id:"seeder",    title:"Seeder",    icon:"🧪", allowRoles:["admin"],             lazy:SeederWindow },
  { id:"reports", title:"Raporlar", icon:"📊", allowRoles:["admin","supervisor", "auditor"], lazy:ReportsWindow },
  { id:"slotting", title:"Slotting Kuralları", icon:"📍", lazy:SlottingRulesEditor, allowRoles:["admin","supervisor"]},
  { id:"replenishment", title:"İkmal Konsolu", icon:"🔄", lazy:ReplenishmentConsole, allowRoles:["admin","supervisor"] },
  { id:"wavebuilder", title:"Wave Builder", icon:"🌊", lazy:WaveBuilder, allowRoles:["admin","supervisor"] },
  { id:"exceptions", title:"İstisnalar", icon:"🚨", lazy:ExceptionsWindow, allowRoles:["admin","supervisor"] },
  { id:"wallboard", title:"Wallboard", icon:"🖥️", allowRoles:["admin","supervisor", "viewer"], lazy:Wallboard },
  { id:"approvals", title:"Barkod Onay", icon:"✅", allowRoles:["admin","supervisor"], lazy:ProductApprovals },
  { id: 'user-roles', title: 'Kullanıcı Rolleri', icon: '👥', lazy: UserRoles, allowRoles: ['admin'] },
  { id: 'mr-board', title: 'Malzeme Talepleri', icon: '🧾', lazy: MRBoard, allowRoles: ['admin', 'supervisor'] },
  { id: "wo-routing", title:"WO Routing", icon:"🧭", allowRoles:["admin","supervisor"], lazy: RoutingEditor },
  { id: "wo-new", title:"WO Yeni", icon:"➕", allowRoles:["admin","supervisor"], lazy: WONew },
  { id: "asn-import", title:"ASN Import", icon:"📄", allowRoles:["admin","supervisor"], lazy: ASNImport },
];
