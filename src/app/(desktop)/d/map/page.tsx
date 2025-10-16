
"use client";
import { GoogleMap, LoadScript, Polyline, Marker } from "@react-google-maps/api";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, onSnapshot } from "firebase/firestore";

export default function MapPage(){
  const [forks,setForks]=useState<any[]>([]);
  useEffect(()=> onSnapshot(collection(db,"forklifts"), s=> setForks(s.docs.map(d=>({id:d.id,...(d.data() as any)})))),[]);

  return (
    <LoadScript googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_API_KEY!}>
      <GoogleMap mapContainerStyle={{width:"100%",height:"90vh"}} zoom={17} center={{lat:40.9923,lng:29.1244}}>
        {forks.map(f=>(
          <Marker key={f.id} position={{lat:f.lat,lng:f.lng}} label={f.id} />
        ))}
        {forks.filter(f=>f.route).map(f=>(
          <Polyline key={f.id} path={f.route} options={{strokeColor:"#00ffcc",strokeOpacity:0.7,strokeWeight:3}} />
        ))}
      </GoogleMap>
    </LoadScript>
  );
}
