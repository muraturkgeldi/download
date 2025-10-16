export function scanAssetNames(raw:string){
  const names = new Set<string>();
  const re = /\^XG([A-Za-z0-9_\-]+)/g; let m:RegExpExecArray|null;
  while ((m = re.exec(raw))) names.add(m[1]);
  return Array.from(names);
}

export function scanAssetNamesFromBody(body:string){
  const names = new Set<string>();
  const re = /\^XG([A-Za-z0-9_\-]+)/g; let m:RegExpExecArray|null;
  while ((m=re.exec(body))) names.add(m[1]);
  return Array.from(names);
}
