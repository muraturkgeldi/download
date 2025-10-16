
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import fetch from "node-fetch";

if (!admin.apps.length) {
    admin.initializeApp();
}

export const assignRoute = functions.firestore
  .document("dispatch/{id}")
  .onCreate(async (snap)=>{
    const task:any = snap.data();
    const forksRef = admin.firestore().collection("forklifts").doc(task.forklift);
    const fSnap = await forksRef.get(); 
    const f = fSnap.data();
    if(!f || !f.lat) return;

    const key = process.env.GOOGLE_API_KEY;
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${f.lat},${f.lng}&destination=${task.dest.lat},${task.dest.lng}&key=${key}`;
    const res = await fetch(url); 
    const json:any = await res.json();
    const points = json.routes?.[0]?.overview_polyline?.points;

    if(points){
      await forksRef.update({ route: decodePolyline(points) });
    }
  });

function decodePolyline(encoded:string){
  let points=[]; 
  let index=0, lat=0, lng=0;
  while(index < encoded.length){
    let b, shift=0, result=0;
    do { 
        b = encoded.charCodeAt(index++) - 63; 
        result |= (b & 0x1f) << shift; 
        shift += 5; 
    } while(b >= 0x20);
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1)); 
    lat += dlat;
    shift=0; result=0;
    do { 
        b = encoded.charCodeAt(index++) - 63; 
        result |= (b & 0x1f) << shift; 
        shift += 5; 
    } while(b >= 0x20);
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1)); 
    lng += dlng;
    points.push({ lat: lat * 1e-5, lng: lng * 1e-5 });
  }
  return points;
}
