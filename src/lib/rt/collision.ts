export type Dyn = { id:string; type:"forklift"|"operator"; x:number; y:number; vx?:number; vy?:number };
export type Hit = { a:string; b:string; dist:number; ttc?:number }; // time-to-collision ~sn

function d2(a:Dyn,b:Dyn){ const dx=a.x-b.x, dy=a.y-b.y; return Math.hypot(dx,dy); }

export function detectCollisions(objs:Dyn[], warnDist=3.0, critDist=1.6){
  const hits:Hit[]=[];
  for (let i=0;i<objs.length;i++){
    for (let j=i+1;j<objs.length;j++){
      const a=objs[i], b=objs[j];
      const dist=d2(a,b); if (dist>warnDist) continue;
      // kaba TTC: relatif hız v·r < 0 ise yaklaşma var
      const rvx=(a.vx||0)-(b.vx||0), rvy=(a.vy||0)-(b.vy||0);
      const rdot = rvx*(b.x-a.x)+rvy*(b.y-a.y);
      const approaching = rdot>0; // eksen yönü tam değil; pratikçe iş görür
      const ttc = approaching && (Math.hypot(rvx,rvy)>0.01) ? dist/Math.hypot(rvx,rvy) : undefined;
      if (dist<=critDist || (approaching && ttc && ttc<3)){ hits.push({ a:a.id, b:b.id, dist, ttc }); }
    }
  }
  return hits;
}
