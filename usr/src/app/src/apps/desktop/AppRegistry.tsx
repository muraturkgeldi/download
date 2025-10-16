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
const LabelsWindow = dynamic(() => import('@/apps/Labels/LabelsWindow'), { ssr: false });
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
const WOGantt = dynamic(() => import('@/app/(desktop)/d/wo/gantt/page'), { ssr: false });
const ReplenishmentConsole = dynamic(() => import('@/app/(desktop)/d/replenishment/page'), { ssr: false });
const SlottingRulesEditor = dynamic(() => import('@/app/(desktop)/d/slotting/page'), { ssr: false });
const ASNImport = dynamic(() => import('@/app/(desktop)/d/asn/import/page'), { ssr: false });
const AnomalyWindow = dynamic(() => import('@/app/(desktop)/d/anomaly/page'), { ssr: false });
const WaveBuilderWindow = dynamic(() => import('@/app/(desktop)/d/wave/builder/page'), { ssr: false });
const AlertsWindow = dynamic(() => import('@/app/(desktop)/d/alerts/page'), { ssr: false });
const OpsWindow = dynamic(() => import('@/app/(desktop)/d/ops/page'), { ssr: false });
const DockPanel = dynamic(() => import('@/app/(desktop)/d/docks/page'), { ssr: false });
const PrintersSettings = dynamic(() => import('@/app/(desktop)/d/settings/printers/page'), { ssr: false });
const WebhookHealth = dynamic(() => import("@/app/(desktop)/d/health/webhooks/page"), { ssr: false });
const LabelTemplates = dynamic(() => import("@/app/(desktop)/d/labels/templates/page"), { ssr: false });
const LabelPlayground = dynamic(() => import("@/app/(desktop)/d/labels/playground/page"), { ssr: false });
const LabelPerf = dynamic(() => import("@/app/(desktop)/d/labels/perf/page"), { ssr: false });
const Telemetry = dynamic(() => import("@/app/(desktop)/d/telemetry/page"), {ssr: false});
const TourShepherd = dynamic(() => import("@/components/TourShepherd"), {ssr: false});
const TrainingAdmin = dynamic(() => import("@/app/(desktop)/d/training/page"), { ssr: false });
const MetricsWindow = dynamic(() => import("@/app/(desktop)/d/metrics/page"), { ssr: false });
const PrintPreview = dynamic(() => import("@/app/(desktop)/d/print/preview/page"), { ssr: false });
const PerfWindow = dynamic(() => import("@/app/(desktop)/d/perf/page"), { ssr: false });
const CapacityHeatmap = dynamic(() => import("@/app/(desktop)/d/capacity/heatmap/page"), { ssr: false });
const MapPage = dynamic(() => import("@/app/(desktop)/d/map/page"), { ssr: false });
const ChecklistSettings = dynamic(() => import('@/app/(desktop)/d/settings/checklist/page'), { ssr: false });
const ChecklistReport = dynamic(() => import('@/app/(desktop)/d/reports/checklist/page'), { ssr: false });
const HolidaysPage = dynamic(() => import('@/app/(desktop)/d/settings/holidays/page'), { ssr: false });
const ScheduleSettings = dynamic(() => import('@/app/(desktop)/d/settings/schedule/page'), { ssr: false });
const LeavesPage = dynamic(() => import('@/app/(desktop)/d/settings/leaves/page'), { ssr: false });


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
  { id: "templates", title: "Şablonlar", icon: "📝", lazy: LabelTemplates, allowRoles: ["admin"] },
  { id: "playground", title: "Etiket Playground", icon: "🧪", lazy: LabelPlayground, allowRoles: ["admin", "supervisor"] },
  { id: 'perf', title: 'Etiket Performans', icon: '⚡', lazy: LabelPerf, allowRoles: ['admin'] },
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
  { id: "wo-gantt", title: "WO Gantt", icon: "📊", allowRoles: ["admin", "supervisor"], lazy: WOGantt },
  { id: "asn-import", title:"ASN Import", icon:"📄", allowRoles:["admin","supervisor"], lazy: ASNImport },
  { id: "anomaly", title: "Anomali Raporu", icon: "📈", lazy: AnomalyWindow, allowRoles: ["admin", "supervisor"] },
  { id: "wave-builder", title: "Wave Builder", icon: "🌊", lazy: WaveBuilderWindow, allowRoles: ["admin", "supervisor"] },
  { id: "alerts", title: "Uyarılar", icon: "🚨", lazy: AlertsWindow, allowRoles: ["admin", "supervisor"] },
  { id: "ops", title: "Ops Panosu", icon: "🚀", lazy: OpsWindow, allowRoles: ["admin", "supervisor", "viewer"]},
  { id: 'docks', title: 'Rampa Planlama', icon: '⚓', lazy: DockPanel, allowRoles: ['admin', 'supervisor'] },
  { id: 'printers', title: 'Yazıcı Ayarları', icon: '🖨️', lazy: PrintersSettings, allowRoles: ['admin'] },
  { id: 'webhook-health', title: 'Webhook Sağlık', icon: '🩺', lazy: WebhookHealth, allowRoles: ['admin', 'supervisor'] },
  { id: 'telemetry', title: 'Telemetri', icon: '📡', lazy: Telemetry, allowRoles: ['admin'] },
  { id: 'tour', title: 'Eğitim Turu', icon: '🎓', lazy: TourShepherd, allowRoles: ['admin', 'supervisor', 'operator', 'user'] },
  { id: 'training', title: 'Eğitim Yönetimi', icon: '🏅', lazy: TrainingAdmin, allowRoles: ['admin', 'supervisor'] },
  { id: 'metrics', title: 'Eğitim KPI', icon: '🎯', lazy: MetricsWindow, allowRoles: ['admin', 'supervisor'] },
  { id: 'print-preview', title: 'Baskı Önizleme', icon: '🖨️', lazy: PrintPreview, allowRoles: ['admin', 'supervisor'] },
  { id: 'perf-metrics', title: 'Performans', icon: '⏱️', lazy: PerfWindow, allowRoles: ['admin'] },
  { id: 'capacity-heatmap', title: 'Kapasite Isı Haritası', icon: '🗺️', allowRoles: ['admin', 'supervisor'], lazy: CapacityHeatmap },
  { id: 'map', title: 'Canlı Harita', icon: '🗺️', allowRoles: ['admin', 'supervisor'], lazy: MapPage },
  { id: 'checklist-settings', title: 'Checklist Ayarları', icon: '📋', allowRoles: ['admin'], lazy: ChecklistSettings },
  { id: 'checklist-report', title: 'Checklist Raporu', icon: '🧾', allowRoles: ['admin', 'supervisor'], lazy: ChecklistReport },
  { id: "holidays", title: "Tatiller", icon: "🗓️", lazy: HolidaysPage, allowRoles: ["admin","supervisor"] },
  { id: "schedule-settings", title: "Vardiya Planı", icon: "🗓️", allowRoles: ["admin","supervisor"], lazy: ScheduleSettings },
  { id: "leaves", title: "İzin Yönetimi", icon: "🌴", allowRoles: ["admin", "supervisor"], lazy: LeavesPage },
];
