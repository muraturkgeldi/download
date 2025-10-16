export type OrgSettings = {
  dock?: { defaultSlotMins?:number; prepBufferMins?:number; postBufferMins?:number; capacity?:Record<string,number>; lateToleranceMins?:number };
  putaway?: { maxLevel?:number; forbidFragileAbove?:number; stackableTags?:string[]; startLoc?:string };
  asn?: { qtyTolerancePct?:number; requireLot?:boolean; expiryHorizonDays?:number };
  roles?: Record<string,string[]>;
  printers?: Record<string, { brand: string; model: string; protocol: "RAW9100" | "IPP"; lang: "PPLB" | "PPLA" | "ZPL" | "EPL" | "TSPL" | "PDF"; host?: string; port?: number; url?: string; media?: string; darkness?: number; }>;
  cc?: { requireApprovals?: boolean; requireDouble?: boolean; tolerancePct?: number; };
  eod?: { requireApprovals?: boolean; };
  alerts?: { eodUnclosedHour?: number; };
};

export function validateSettings(s: any): {ok:true, data:OrgSettings} | {ok:false, errors:string[]} {
  const errs:string[]=[]; const num=(v:any)=>typeof v==="number" && isFinite(v);
  if (s.dock){
    if (s.dock.defaultSlotMins!=null && !num(s.dock.defaultSlotMins)) errs.push("dock.defaultSlotMins number");
    if (s.dock.capacity && typeof s.dock.capacity!=="object") errs.push("dock.capacity object");
  }
  if (s.putaway){
    if (s.putaway.maxLevel!=null && !num(s.putaway.maxLevel)) errs.push("putaway.maxLevel number");
  }
  if (s.asn){
    if (s.asn.qtyTolerancePct!=null && !num(s.asn.qtyTolerancePct)) errs.push("asn.qtyTolerancePct number");
  }
  if (s.printers && typeof s.printers !== 'object') errs.push("printers must be an object");
  if (errs.length) return { ok:false, errors:errs };
  return { ok:true, data:s as OrgSettings };
}
