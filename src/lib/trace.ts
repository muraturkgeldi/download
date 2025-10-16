"use client";

export function mark(name:string){ 
    if (typeof performance !== "undefined") {
        performance.mark(name); 
    }
}
export function measure(name:string, start:string, end:string){
  if (typeof performance !== "undefined") {
    performance.mark(end); 
    const m = performance.measure(name, start, end);
    return m.duration;
  }
  return 0;
}
