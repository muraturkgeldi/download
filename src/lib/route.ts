import { locToPoint } from "./locationMap";
import { compareLoc } from "./locationOrder";

type Node = { id: string; loc?: string };

function dist(a: Node, b: Node) {
  const pa = locToPoint(a.loc); const pb = locToPoint(b.loc);
  if (pa && pb) {
    const dx = pa.x - pb.x; const dy = pa.y - pb.y;
    return Math.hypot(dx, dy);
  }
  // Koordinat yoksa, doğal sıralamayı yakınlık kabul et
  return Math.abs(compareLoc(a.loc, b.loc));
}

// Yakın komşu başlangıç
export function routeNearestNeighbor(nodes: Node[], startIndex = 0) {
  if (!nodes.length) return nodes;
  const remaining = nodes.map((n, i) => ({...n, _i:i}));
  const route: Node[] = [];
  let cur = remaining.splice(startIndex,1)[0];
  route.push(cur);
  while (remaining.length) {
    let bestIdx = 0, bestD = Infinity;
    for (let i=0;i<remaining.length;i++){
      const d = dist(cur, remaining[i]);
      if (d < bestD) { bestD = d; bestIdx = i; }
    }
    cur = remaining.splice(bestIdx,1)[0];
    route.push(cur);
  }
  return route;
}

// 2-opt iyileştirme
export function twoOpt(route: Node[]) {
  const r = route.slice();
  let improved = true;
  function segDist(a:Node,b:Node,c:Node,d:Node){ return dist(a,b)+dist(c,d); }
  function segDistSwap(a:Node,b:Node,c:Node,d:Node){ return dist(a,c)+dist(b,d); }
  while (improved) {
    improved = false;
    for (let i=1; i<r.length-2; i++){
      for (let k=i+1; k<r.length-1; k++){
        const a=r[i-1], b=r[i], c=r[k], d=r[k+1];
        if (segDist(a,b,c,d) > segDistSwap(a,b,c,d)) {
          const rev = r.slice(i, k+1).reverse();
          r.splice(i, k-i+1, ...rev);
          improved = true;
        }
      }
    }
  }
  return r;
}

// Tam rota: doğal sırala -> NN -> 2opt
export function optimizeRoute(nodes: Node[], startIndex=0) {
  const base = nodes.slice().sort((a,b)=>compareLoc(a.loc, b.loc));
  const nn = routeNearestNeighbor(base, startIndex);
  return twoOpt(nn);
}
