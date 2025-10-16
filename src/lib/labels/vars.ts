// ${payload.sku | upper}
// ${payload.qty | pad:5,"0"}  -> 00042
// ${payload.batch | substr:0,8}
// ${payload.date | datefmt:"YYMMDD"}  (Date veya ISO)
// ${payload.price | numfmt:"#,##0.00"}

function asDate(v:any){ if (v instanceof Date) return v; const d=new Date(v); return isNaN(+d)? null : d; }
function fmtDate(d:Date, patt:string){
  const pad=(n:number,l=2)=> String(n).padStart(l,"0");
  const YY=pad(d.getFullYear()%100), YYYY=String(d.getFullYear()), MM=pad(d.getMonth()+1), DD=pad(d.getDate());
  return patt.replaceAll("YYYY",YYYY).replaceAll("YY",YY).replaceAll("MM",MM).replaceAll("DD",DD);
}
function numfmt(n:number, patt:string){
  // çok basit #,##0.00 → Intl’le yaklaş
  const m = patt.match(/0\.([0-9]+)/); const frac = m? m[1].length : 0;
  return new Intl.NumberFormat("tr-TR", { minimumFractionDigits: frac, maximumFractionDigits: frac }).format(n);
}

type Fn = (v:any, ...args:any[])=>any;
const fns:Record<string,Fn> = {
  upper:(v)=> String(v??"").toUpperCase(),
  lower:(v)=> String(v??"").toLowerCase(),
  pad:(v, len=2, ch="0")=> String(v??"").padStart(Number(len), String(ch)),
  substr:(v, a=0, b=9999)=> String(v??"").substring(Number(a), Number(b)),
  datefmt:(v, patt="YYYY-MM-DD")=> { const d=asDate(v); return d? fmtDate(d, patt) : ""; },
  numfmt:(v, patt="#,##0.##")=> numfmt(Number(v||0), patt),
};

export function renderVars(body:string, ctx:any){
  // ${ path | fn:arg1,arg2 | fn2 }
  const re = /\$\{\s*([^}|]+)(\s*\|\s*[^}]+)?\s*\}/g;
  return body.replace(re, (_, path, pipes)=>{
    // path: payload.x.y veya env.x
    const get=(p:string, o:any)=> p.split(".").reduce((a,k)=> (a?.[k]), o);
    let val = get(String(path).trim(), { payload:ctx.payload, env:ctx.env }) ?? "";
    if (pipes){
      const parts = String(pipes).split("|").map(s=>s.trim()).filter(Boolean);
      for (const pp of parts){
        const [name, argStr] = pp.split(":",2);
        const args = argStr? argStr.split(",").map(x=> x.trim().replace(/^"(.*)"$/,"$1")) : [];
        const fn = fns[name]; if (fn) val = fn(val, ...args);
      }
    }
    return String(val);
  });
}
