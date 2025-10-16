export function pickGfProfile(asset:any, want?:string){
  if (want && asset?.profiles?.[want]) return asset.profiles[want];
  return asset?.profiles?.default || { threshold:170, dither:true };
}

export function pickByTraffic<T extends string>(weights:Record<T,number>|undefined, fallback:T){
  const entries = Object.entries(weights||{}) as [T,number][];
  const sum = entries.reduce((a, [,w])=>a+(w||0),0);
  if (!sum) return fallback;
  let r = Math.random()*sum;
  for (const [k,w] of entries){ r -= (w||0); if (r<=0) return k; }
  return fallback;
}
export function pickVariant(asset:any, page:{w:number;h:number}, hint?:string){
  if (hint) return hint;
  const auto = (asset.rollout?.variant)
    ? pickByTraffic(asset.rollout.variant, "A6" as any)
    : "A6";
  return auto;
}
export function pickProfile(asset:any, hint?:string){
  if (hint) return hint;
  return (asset.rollout?.profile)
    ? pickByTraffic(asset.rollout.profile, "default" as any)
    : "default";
}
