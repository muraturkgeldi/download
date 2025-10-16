
export function insidePoly(pt:{lat:number;lng:number}, poly:{lat:number;lng:number}[]){
  // ray casting
  let x=pt.lng, y=pt.lat, inside=false;
  for(let i=0,j=poly.length-1; i<poly.length; j=i++){
    const xi=poly[i].lng, yi=poly[i].lat, xj=poly[j].lng, yj=poly[j].lat;
    const inter = ((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi+1e-9)+xi);
    if(inter) inside = !inside;
  }
  return inside;
}
export function haversine(a:{lat:number;lng:number}, b:{lat:number;lng:number}){
  const R=6371000, toRad=(d:number)=>d*Math.PI/180;
  const dφ=toRad(b.lat-a.lat), dλ=toRad(b.lng-a.lng);
  const φ1=toRad(a.lat), φ2=toRad(b.lat);
  const h = Math.sin(dφ/2)**2 + Math.cos(φ1)*Math.cos(φ2)*Math.sin(dλ/2)**2;
  return 2*R*Math.asin(Math.sqrt(h)); // metre
}

      