const AIs: Record<string,{len:number|[number,number]; name:string}> = {
  "01": { len:14, name:"GTIN" },
  "10": { len:[1,20], name:"Batch" },
  "17": { len:6,  name:"ExpiryYYMMDD" },
  "21": { len:[1,20], name:"Serial" },
  "240":{ len:[1,30], name:"Addl" },
  "3103":{ len:6, name:"NetWeightKg3" }, // 3 dec
  // ihtiyaca göre genişlet
};

export function parseGS1(input:string){
  // FNC1 = ASCII 29 (GS), bazen <GS>, ␝, \u001D
  const gs = /\u001D|<GS>|␝/g;
  const s = input.replace(gs, "\u001D"); // normalize
  const out: Record<string,string> = {};
  let i=0;
  while (i<s.length){
    // en uzun AI eşleşmesini dene
    let ai="";
    for (let k=4;k>=2;k--){ // AI can be 2 to 4 digits
      const cand = s.slice(i, i+k);
      if (AIs[cand]){ ai=cand; break; }
    }
    if (!ai) break;
    i += ai.length;
    const spec = AIs[ai];
    if (typeof spec.len==="number"){
      out[ai] = s.slice(i, i+spec.len); i += spec.len;
    }else{
      const [minL,maxL]=spec.len;
      // değişken uzunluk → GS görünce dur
      let j=i; while (j<Math.min(s.length,i+maxL) && s[j] !== "\u001D") j++;
      out[ai] = s.slice(i, j); i = (s[j]==="\u001D") ? j+1 : j;
      if (out[ai].length<minL) throw new Error(`AI(${ai}) too short`);
    }
  }
  return out;
}

export function toUDI(gs:Record<string,string>){
  return {
    di: gs["01"] || null,
    pi: { lot: gs["10"]||null, exp: gs["17"]||null, serial: gs["21"]||null }
  };
}

export function buildGS1(p:Record<string,string>){
  // p: {"01":"08600031390013","17":"260630","10":"BATCH1"}
  const order = Object.keys(p).sort((a,b)=> a.length===b.length? a.localeCompare(b): b.length-a.length); // önce uzun AI’lar
  return order.map(ai=>{
    const spec=AIs[ai]; const v=p[ai];
    if (!v) return "";
    if (typeof spec.len==="number") return ai + v.padEnd(spec.len, "0").slice(0,spec.len);
    return ai + v + "\u001D"; // değişken uzunluk → FNC1 terminator
  }).join("").replace(/\u001D$/,"");
}
