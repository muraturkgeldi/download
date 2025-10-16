export function diffLines(a:string, b:string){
  const A = a.split(/\r?\n/), B = b.split(/\r?\n/);
  const max = Math.max(A.length, B.length);
  const out: { type:"same"|"add"|"del"; a?:string; b?:string }[] = [];
  for (let i=0;i<max;i++){
    const l = A[i], r = B[i];
    if (l === r) out.push({ type:"same", a:l, b:r });
    else {
      if (l !== undefined) out.push({ type:"del", a:l });
      if (r !== undefined) out.push({ type:"add", b:r });
    }
  }
  return out;
}
