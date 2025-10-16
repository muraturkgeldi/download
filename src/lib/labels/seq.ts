export type SeqCfg = { start:number; step:number; pad?:number; prefix?:string; suffix?:string };
export function makeSequencer(cfg:SeqCfg){
  let cur = cfg.start;
  return ()=> {
    const v = cur; cur += cfg.step;
    const body = cfg.pad ? String(v).padStart(cfg.pad,"0") : String(v);
    return (cfg.prefix||"") + body + (cfg.suffix||"");
  };
}
