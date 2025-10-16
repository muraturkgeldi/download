
import { haversine } from "./geo";

function haversinePointToSegment(p: {lat:number, lng:number}, a: {lat:number, lng:number}, b: {lat:number, lng:number}): number {
    const l2 = haversine(a, b) ** 2;
    if (l2 === 0) return haversine(p, a);
    let t = ((p.lng - a.lng) * (b.lng - a.lng) + (p.lat - a.lat) * (b.lat - a.lat)) / l2;
    t = Math.max(0, Math.min(1, t));
    const projection = {
        lat: a.lat + t * (b.lat - a.lat),
        lng: a.lng + t * (b.lng - a.lng)
    };
    return haversine(p, projection);
}

export function nearestDistMeters(pt:{lat:number;lng:number}, path:{lat:number;lng:number}[]){
  let best = Infinity;
  for (let i=1;i<path.length;i++){
    const a = path[i-1], b = path[i];
    const d = haversinePointToSegment(pt, a, b);
    if (d < best) best = d;
  }
  return best;
}

export function approxPathLengthMeters(path:{lat:number,lng:number}[]){
    let total = 0;
    for(let i=1; i < path.length; i++) {
        total += haversine(path[i-1], path[i]);
    }
    return total;
}

      