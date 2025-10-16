export function shortestPath(from:any, to:any, graph:any){
  // graph: { [loc]: { x,y, neighbors:[loc...] } }
  const q = [from];
  const visited = new Set([from]);
  const prev:any = {};
  while(q.length){
    const cur = q.shift()!;
    if(cur===to) break;
    for(const n of (graph[cur]?.neighbors||[])){
      if(!visited.has(n)){
        visited.add(n); prev[n]=cur; q.push(n);
      }
    }
  }
  const path=[to]; let p=to;
  while(prev[p]){ p=prev[p]; path.unshift(p); }
  return path;
}
