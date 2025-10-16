import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

export const onTelemetryIncident = functions.firestore
  .document("telemetry/{id}")
  .onCreate(async (snap)=>{
    const r:any=snap.data(); const fid=r.forkId; const ts=r.ts?.toDate?.()?.getTime?.()||Date.now();
    // son 3 paketi al
    const since = new Date(ts-5000);
    const qs = await db.collection("telemetry").where("forkId","==",fid).where("ts",">=",since).orderBy("ts","asc").get();
    const pts = qs.docs.map(d=>({ ...(d.data() as any), t: d.data().ts.toDate().getTime() }));
    if (pts.length<3) return;

    function speed(a:any,b:any){
      const dt=(b.t-a.t)/1000; if(dt<=0) return 0;
      const dx=b.x-a.x, dy=b.y-a.y; const dist=Math.hypot(dx,dy); // grid
      const GRID_M=1.0; // 1 grid kaç metre? ayardan çek
      return (dist*GRID_M)/dt;
    }
    const v1=speed(pts[pts.length-3], pts[pts.length-2]);
    const v2=speed(pts[pts.length-2], pts[pts.length-1]);
    const dv = (v2 - v1);
    const dt = (pts[pts.length-1].t - pts[pts.length-2].t)/1000;
    const a  = dv / Math.max(dt,0.001); // m/s^2

    const A_THRESH = -3.5; // ani fren eşik (m/s^2)
    const STOP_THRESH = 0.1; // m/s ~ durma
    if (a <= A_THRESH || (v1>1.0 && v2<STOP_THRESH && dt<=2)){
      await db.collection("incidents").add({
        forkId: fid, at: admin.firestore.FieldValue.serverTimestamp(),
        kind: (a<=A_THRESH) ? "hard_brake" : "sudden_stop",
        v1, v2, a
      });
    }
  });
