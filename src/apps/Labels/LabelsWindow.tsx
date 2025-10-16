"use client";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import QRCode from "qrcode";
import jsPDF from "jspdf";

type Product = { id:string; sku:string; name:string; barcodes?:string[] };
type Location = { id:string; code:string; name?:string };
type Shipment = { id:string; code:string; customer?:string; date:string };

// Placeholder for applyPlaceholders
const applyPlaceholders = (template: string, payload: any, isTest: boolean = false) => {
    let result = template;
    for (const key in payload) {
        result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), payload[key]);
    }
    return result;
};


export default function LabelsWindow() {
  const [tab, setTab] = useState<"product"|"location"|"shipment">("product");
  const [products, setProducts] = useState<Product[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [filter, setFilter] = useState("");
  const [paper, setPaper] = useState<"A4"|"A6">("A4");
  const [cols, setCols] = useState(3);          // A4 üzerinde kaç sütun
  const [rows, setRows] = useState(8);          // A4 üzerinde kaç satır
  const [mmMargin, setMmMargin] = useState(6);  // kenar boşluk
  
  // States for the new ZPL template editor part
  const [cur, setCur] = useState<{body: string, lang: string} | null>(null);
  const [sample, setSample] = useState('{}');


  useEffect(() => {
    onSnapshot(query(collection(db,"products"), orderBy("sku")), s => {
      setProducts(s.docs.map(d=>({ id:d.id, ...(d.data() as any)})));
    });
    onSnapshot(collection(db,"locations"), s => {
      setLocations(s.docs.map(d=>({ id:d.id, ...(d.data() as any)})));
    });
    onSnapshot(query(collection(db,"shipments"), orderBy("date","desc")), s => {
      setShipments(s.docs.map(d=>({ id:d.id, ...(d.data() as any)})));
    });
  }, []);

  const list = useMemo(() => {
    const t = filter.trim().toLowerCase();
    const take = (arr:any[], fns:((x:any)=>string)[]) =>
      !t ? arr : arr.filter(x => fns.some(fn => (fn(x)||"").toLowerCase().includes(t)));
    if (tab==="product")  return take(products, [(x)=>x.sku,(x)=>x.name,(x)=> (x.barcodes||[]).join(",")]);
    if (tab==="location") return take(locations, [(x)=>x.code,(x)=>x.name||""]);
    return take(shipments, [(x)=>x.code,(x)=>x.customer||""]);
  }, [tab, filter, products, locations, shipments]);

  async function makeQR(text:string, size=256) {
    return await QRCode.toDataURL(text, { errorCorrectionLevel:"M", margin:0, width:size });
  }

  const printPDF = async () => {
    // sayfa ölçüleri (mm)
    const size = paper==="A4" ? { w:210, h:297 } : { w:105, h:148 }; // A6
    const doc = new jsPDF({ unit:"mm", format: [size.w, size.h] });
    const cellW = (size.w - mmMargin*2) / (paper==="A4" ? cols : 2);
    const cellH = (size.h - mmMargin*2) / (paper==="A4" ? rows : 4);

    const items = list.slice(0, 200); // güvenli sınır

    for (let idx=0; idx<items.length; idx++) {
      const r = Math.floor(idx / (paper==="A4" ? cols : 2));
      const c = idx % (paper==="A4" ? cols : 2);
      if (r && (idx % ((paper==="A4" ? cols : 2) * (paper==="A4" ? rows : 4)) === 0)) {
        doc.addPage();
      }
      const pageCap = (paper==="A4" ? cols : 2) * (paper==="A4" ? rows : 4);
      const localIdx = idx % pageCap;
      const rr = Math.floor(localIdx / (paper==="A4" ? cols : 2));
      const cc = localIdx % (paper==="A4" ? cols : 2);

      const x = mmMargin + cc*cellW;
      const y = mmMargin + rr*cellH;

      let title = "", codeText = "", qrPayload = "";
      const currentItem = items[idx];
      if (tab==="product") {
        title    = `${currentItem.sku}`;
        codeText = currentItem.name || "";
        qrPayload= `SKU:${currentItem.sku}`;
      } else if (tab==="location") {
        title    = `LOC:${currentItem.code}`;
        codeText = currentItem.name || "";
        qrPayload= `LOC:${currentItem.code}`;
      } else {
        title    = `SHP:${currentItem.code}`;
        codeText = currentItem.customer || "";
        qrPayload= `SHP:${currentItem.code}`;
      }

      const qr = await makeQR(qrPayload, 300);
      const pad = 2;
      const box = Math.min(cellW, cellH) - pad*2;
      const qrSize = Math.min(box*0.6, 40); // mm -> px çevrimini jsPDF kendisi yapar

      // çerçeve
      doc.setDrawColor(230); doc.rect(x, y, cellW, cellH);

      // başlık
      doc.setFontSize(11); doc.text(title, x+pad, y+6);

      // QR
      doc.addImage(qr, "PNG", x+pad, y+10, qrSize, qrSize);

      // alt yazı
      doc.setFontSize(9);
      const wrap = (s:string, max=26) => (s||"").length>max ? s.slice(0,max-1)+"…" : (s||"");
      doc.text(wrap(codeText), x+pad, y+10+qrSize+5);

      // küçük referans
      doc.setFontSize(7);
      doc.text(qrPayload, x+pad, y+cellH-3);
    }

    doc.save(`labels-${tab}-${new Date().toISOString().slice(0,10)}.pdf`);
  };

  async function testPrint(){
    if (!cur) return;
    let payload:any={}; try{ payload = JSON.parse(sample); }catch{ alert("Örnek JSON hatalı"); return; }
    const filled = applyPlaceholders(cur.body, payload, true);
  
    // Basit profil seçimi (org_settings’den çekebilirsiniz; burada prompt)
    const mode = prompt("Printer? (ARGOX_MAIN/HP_DOC)", "ARGOX_MAIN");
    const profiles = {
      ARGOX_MAIN: { host:"10.0.0.41", port:9100, lang:(cur.lang==="TSPL"?"TSPL":(cur.lang==="ZPL"?"PPLB":cur.lang)) },
      HP_DOC:     { url:"http://10.0.0.50:631/ipp/print", lang:"PDF" }
    };
    const profile = (profiles as any)[mode||"ARGOX_MAIN"];
    if (!profile) return;
  
    if (profile.lang==="PDF"){
      alert("Bu şablon etiket dili, PDF değil. Evrak için PDF şablonu/route kullanın.");
      return;
    }
  
    const res = await fetch("/api/print/queue", {
      method:"POST",
      body: JSON.stringify({ lang: profile.lang, payload: filled, profile })
    });
    if (res.ok) alert("Test çıktı kuyruklandı ✓"); else alert("Yazdırma hatası");
  }


  return (
    <div className="w-full h-full p-3 text-sm">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex rounded-xl overflow-hidden border border-white/10">
          {(["product","location","shipment"] as const).map(k=>(
            <button key={k} onClick={()=>setTab(k)}
              className={`px-3 py-2 ${tab===k?"bg-white/15":"bg-white/5"}`}>{k}</button>
          ))}
        </div>
        <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Ara"
               className="ml-2 flex-1 bg-white/5 border border-white/10 rounded px-2 py-2"/>
        <select value={paper} onChange={e=>setPaper(e.target.value as any)}
                className="bg-white/5 border border-white/10 rounded px-2 py-2">
          <option value="A4">A4</option><option value="A6">A6</option>
        </select>
        {paper==="A4" && (
          <>
            <input type="number" value={cols} onChange={e=>setCols(Number(e.target.value)||3)}
                   className="w-16 bg-white/5 border border-white/10 rounded px-2 py-2" title="Sütun"/>
            <input type="number" value={rows} onChange={e=>setRows(Number(e.target.value)||8)}
                   className="w-16 bg-white/5 border border-white/10 rounded px-2 py-2" title="Satır"/>
          </>
        )}
        <input type="number" value={mmMargin} onChange={e=>setMmMargin(Number(e.target.value)||6)}
               className="w-20 bg-white/5 border border-white/10 rounded px-2 py-2" title="Kenar (mm)"/>
        <button onClick={printPDF} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500">PDF Oluştur</button>
        <button onClick={testPrint} className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-500">Test Yazdır</button>

      </div>

      {/* Önizleme listesi */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 overflow-auto" style={{maxHeight:"calc(100vh - 120px)"}}>
        {list.map((x:any)=>(
          <div key={x.id} className="rounded-xl bg-white/5 border border-white/10 p-2">
            <div className="font-medium text-xs mb-1">
              {tab==="product" && `${x.sku} — ${x.name}`}
              {tab==="location" && `${x.code} — ${x.name||""}`}
              {tab==="shipment" && `${x.code} — ${x.customer||""}`}
            </div>
            <div className="text-[10px] text-white/60">
              {tab==="product" && (x.barcodes?.join(", ") || "barkod yok")}
              {tab==="shipment" && `Tarih: ${x.date}`}
            </div>
          </div>
        ))}
        {!list.length && <div className="text-white/60 text-sm p-4">Kayıt yok</div>}
      </div>
    </div>
  );
}
