export function maskToRegex(mask:string){
  let r="^"; for(const ch of mask){
    if (ch==="A") r+="[A-Z]";
    else if (ch==="9") r+="\\d";
    else if (ch==="*") r+="[A-Z0-9]";
    else if (ch==="#") r+=".";
    else r+= ch.replace(/[-/\\^$*+?.()|[\]{}]/g,"\\$&");
  } return new RegExp(r+"$","i");
}
export function autoFormat(mask:string, raw:string){
  // basit: sabit karakterleri maskeden al, serbest yerlere sırayla doldur
  const out:string[]=[]; let i=0;
  for (const ch of mask){
    if ("A9*#".includes(ch)){
      let v=""; while(i<raw.length){ const c=raw[i++].toUpperCase(); if (ch==="A" && /[A-Z]/.test(c)) { v=c; break; }
        if (ch==="9" && /\d/.test(c)) { v=c; break; }
        if (ch==="*" && /[A-Z0-9]/.test(c)) { v=c; break; }
        if (ch==="#" && c) { v=c; break; }
      } out.push(v||"_");
    }else out.push(ch);
  }
  return out.join("");
}
