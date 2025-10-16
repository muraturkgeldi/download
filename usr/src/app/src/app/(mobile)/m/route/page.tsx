
"use client";
import { useEffect, useState } from "react";
import { GoogleMap, LoadScript, Polyline, Marker } from "@react-google-maps/api";
import { db } from "@/lib/firebase/config";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { nearestDistMeters, approxPathLengthMeters } from "@/lib/geo"; 
import { maybeReroute } from "@/lib/reroute";

export default function MobileRoute(){
  const forkId="FORK001";
  const [fork,setFork]=useState<any>({});
  
  useEffect(()=> {
    const unsub = onSnapshot(doc(db,"forklifts",forkId), async (s)=>{
        const f:any = s.data(); 
        if(!f) return; setFork(f);
        
        // canlı re-route tetiklemesi
        if (f?.route && f?.dest && typeof f.lat==="number" && typeof f.lng==="number"){
          const cur = { lat:f.lat, lng:f.lng };
          const len = Math.max(1, approxPathLengthMeters(f.route));
          const dist = nearestDistMeters(cur, f.route);
          const ratio = dist / len;
          const newPath:any = await maybeReroute({ cur, dest:f.dest, waypoints:f.waypoints, deviationRatio:ratio });
          if (newPath) {
            await updateDoc(doc(db,"forklifts",forkId), { route:newPath, reroutedAt:new Date() });
          }
        }
      });
      return () => unsub();
  },[forkId]);

  return (
    <LoadScript googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_API_KEY!}>
      <GoogleMap mapContainerStyle={{width:"100%",height:"100vh"}} zoom={18} center={{lat:fork.lat||0,lng:fork.lng||0}}>
        {fork.lat && <Marker position={{lat:fork.lat,lng:fork.lng}} label="Ben" />}
        {fork.route && <Polyline path={fork.route} options={{strokeColor:"#FFD700",strokeWeight:4}} />}
      </GoogleMap>
    </LoadScript>
  );
}
