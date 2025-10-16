
"use client";
import { LoadScript, GoogleMap, DrawingManager, Polygon } from "@react-google-maps/api";
import { addDoc, collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useEffect, useState } from "react";

export default function SpeedZones(){
  const [zones,setZones]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"speed_zones"), s=> setZones(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);

  async function onComplete(poly:any){
    const path = poly.getPath().getArray().map((p:any)=>({ lat:p.lat(), lng:p.lng() }));
    const name = prompt("Bölge adı:");
    const limit = Number(prompt("Hız limiti (km/s):","5")||"5");
    await addDoc(collection(db,"speed_zones"), { name, limitKph:limit, polygon:path });
    poly.setMap(null);
  }

  return (
    <LoadScript googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_API_KEY!} libraries={["drawing"]}>
      <GoogleMap mapContainerStyle={{width:"100%",height:"80vh"}} zoom={17} center={{lat:40.99,lng:29.12}}>
        <DrawingManager options={{ drawingControlOptions:{ drawingModes:["polygon"]}}}
          onPolygonComplete={onComplete}/>
        {zones.map(z=> <Polygon key={z.id} paths={z.polygon} options={{fillColor:"#f59e0b",fillOpacity:0.2,strokeColor:"#f59e0b"}}/>)}
      </GoogleMap>
    </LoadScript>
  );
}
