type Pt = { id:string; x:number; y:number };
function d(a:Pt,b:Pt){ const dx=a.x-b.x, dy=a.y-b.y; return Math.hypot(dx,dy); }

export function nextTask(current:Pt, queue:Pt[], locked:Set<string> = new Set()){
  // NN: en yakın açık görev
  let best:Pt|undefined; let bestD=1e18;
  for (const t of queue){ if(locked.has(t.id)) continue; const dd=d(current,t); if (dd<bestD){ bestD=dd; best=t; } }
  return best;
}

export function twoOpt(order:number[], pts:Pt[]){
  let improved=true;
  while(improved){ improved=false;
    for(let i=1;i<order.length-2;i++){
      for(let j=i+1;j<order.length-1;j++){
        const a=order[i-1], b=order[i], c=order[j], e=order[j+1];
        const gain = (d(pts[a],pts[b])+d(pts[c],pts[e])) - (d(pts[a],pts[c])+d(pts[b],pts[e]));
        if (gain>1e-6){ order=[...order.slice(0,i), ...order.slice(i,j+1).reverse(), ...order.slice(j+1)]; improved=true; }
      }
    }
  } return order;
}
