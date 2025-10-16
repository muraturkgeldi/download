/** ZPL/TSPL şablonundan {{var}} ve {{#var}} blok anahtarlarını çıkarır */
export function extractVars(tpl: string){
  const set = new Set<string>();
  // Match {{VAR}}, {{#VAR}}, {{/VAR}}, {{CMD:VAR}}, {{CMD:VAR,arg}}
  const regex = /\{\{([#\/]?)?([A-Z]+:)?([a-zA-Z0-9_]+)(?:,.*?)?\}\}/g;
  let match;
  while ((match = regex.exec(tpl)) !== null) {
    set.add(match[3]);
  }
  return Array.from(set);
}

/** Vars listesine göre data'yı doğrula; boş değeri zorunluysa uyarı üret */
export function validateData(required: string[], data: Record<string, any>){
  const missing: string[] = [];
  for (const k of required){
    const v = data[k];
    if (v === undefined || v === null || v === "") missing.push(k);
  }
  return { ok: missing.length === 0, missing };
}
