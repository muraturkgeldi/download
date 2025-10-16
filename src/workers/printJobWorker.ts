import { collection, onSnapshot, updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { sendTSPL } from "@/lib/printing/send";
import { buildMultiPartLabel } from "@/lib/printing/buildLabel";
import multiTpl from "@/label_templates/multi_part.tspl";

export function attachPrintWorker(selectedPrinter:any){
  return onSnapshot(collection(db,"print_jobs"), async (s)=>{
    for (const d of s.docs){
      const job:any = d.data();
      if (job.status!=="queued") continue;
      try{
        const raw = buildMultiPartLabel(multiTpl, {
          consignee: job.payload.sku, // demo
          shipmentId: job.manifestId,
          total: 1, index: 1
        });
        await sendTSPL(raw, selectedPrinter);
        await updateDoc(doc(db,"print_jobs", d.id), { status:"done", doneAt: new Date() });
      }catch(e){
        const tr=(job.try||0)+1;
        await updateDoc(doc(db,"print_jobs", d.id), { status: tr>=5 ? "failed":"queued", try: tr, lastErr: String((e as any)?.message||e) });
      }
    }
  });
}
