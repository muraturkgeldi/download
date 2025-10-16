


function decodePolyline(encoded:string){
  let points=[]; let index=0, lat=0, lng=0;
  while(index < encoded.length){
    let b, shift=0, result=0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while(b >= 0x20);
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1)); lat += dlat;
    shift=0; result=0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while(b >= 0x20);
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1)); lng += dlng;
    points.push({ lat: lat * 1e-5, lng: lng * 1e-5 });
  }
  return points;
}

export async function getOptimizedRoute(points:{lat:number,lng:number}[]){
  const key = process.env.NEXT_PUBLIC_GOOGLE_API_KEY!;
  const origin = `${points[0].lat},${points[0].lng}`;
  const dest   = `${points.at(-1)!.lat},${points.at(-1)!.lng}`;
  const waypoints = points.slice(1,-1).map(p=>`${p.lat},${p.lng}`).join("|");
  
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${dest}&waypoints=optimize:true|${waypoints}&key=${key}`;
  const res = await fetch(url);
  const data = await res.json();
  if(!data.routes?.length) throw new Error("No route found");
  return data.routes[0];
}

export async function liveReroute(origin:{lat:number;lng:number}, dest:{lat:number;lng:number}, waypoints:{lat:number;lng:number;lock?:boolean}[]=[]){
  const key = process.env.NEXT_PUBLIC_GOOGLE_API_KEY!;
  const locked = waypoints.filter((w:any)=>w.lock);
  const free   = waypoints.filter((w:any)=>!w.lock);
  const seq = [
    ...locked.map(w=>`${w.lat},${w.lng}`),
    ...free.map(w=>`${w.lat},${w.lng}`)
  ];
  const optPrefix = free.length ? "optimize:true|" : "";
  const wp = seq.length
    ? "&waypoints=" + encodeURIComponent(optPrefix + seq.join("|"))
     : "";
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${dest.lat},${dest.lng}${wp}&key=${key}`;
  const res = await fetch(url);
  const data = await res.json();
  const poly = data.routes?.[0]?.overview_polyline?.points; if (!poly) throw new Error("route");
  return decodePolyline(poly);
}


  
