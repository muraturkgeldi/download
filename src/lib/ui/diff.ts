export function diffInline(oldStr:string, newStr:string){
  // basit LCS tabanlı kelime diff
  const oa = oldStr.split(/(\s+)/), na = newStr.split(/(\s+)/);
  const dp:number[][] = Array(oa.length+1).fill(0).map(()=>Array(na.length+1).fill(0));
  for(let i=oa.length-1;i>=0;i--) for(let j=na.length-1;j>=0;j--)
    dp[i][j]= oa[i]===na[j]? dp[i+1][j+1]+1 : Math.max(dp[i+1][j], dp[i][j+1]);
  const outOld:string[]=[], outNew:string[]=[];
  let i=0,j=0;
  while(i<oa.length && j<na.length){
    if(oa[i]===na[j]){ outOld.push(esc(oa[i])); outNew.push(esc(na[j])); i++; j++; }
    else if(dp[i+1][j]>=dp[i][j+1]){ outOld.push(`<mark class="bg-rose-800/40">${esc(oa[i++])}</mark>`); }
    else { outNew.push(`<mark class="bg-emerald-800/40">${esc(na[j++])}</mark>`); }
  }
  for(;i<oa.length;i++) outOld.push(`<mark class="bg-rose-800/40">${esc(oa[i])}</mark>`);
  for(;j<na.length;j++) outNew.push(`<mark class="bg-emerald-800/40">${esc(na[j])}</mark>`);
  return { oldHtml: outOld.join(""), newHtml: outNew.join("") };
}
function esc(s:string){ return s.replace(/[&<>]/g,m=>({ "&":"&amp;","<":"&lt;",">":"&gt;" }[m] as string)); }
