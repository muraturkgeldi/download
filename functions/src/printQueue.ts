import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}

async function sendToPrinter(label: string, printer: any) {
    // This is a placeholder. In a real scenario, you would integrate
    // with a printing service or a direct printing library.
    console.log(`Printing to ${printer}: ${label}`);
    // Simulate a potential failure
    if (Math.random() < 0.1) {
        throw new Error("Printer is offline or out of paper.");
    }
    return Promise.resolve();
}

export const onPrintEnqueue = functions.firestore
  .document("print_queue/{id}")
  .onCreate(async (snap)=>{
    const { printer, label } = snap.data() as any;
    try {
      await sendToPrinter(label, printer);
      await snap.ref.set({ status:"done", doneAt: admin.firestore.FieldValue.serverTimestamp() }, {merge:true});
    } catch(e:any){
      await snap.ref.set({ status:"error", error:String(e?.message || e) }, {merge:true});
    }
  });
