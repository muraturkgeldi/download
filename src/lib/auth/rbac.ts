export type Role = "admin"|"shipping"|"warehouse"|"qa"|"viewer";
type Perm = { read:string[]; write:string[]; fields?:Record<string,string[]> }; // collection → roles
export const POLICY:Perm = {
  read:  ["orders","pallets","products","customers","label_templates"],
  write: ["print_jobs","pallets"],
  fields: {
    "orders.vatNo":      ["admin","shipping"],
    "customers.vatNo":   ["admin","shipping"],
    "orders.cost":       ["admin"], // saklanacak alan örneği
  }
};

export function hasRole(user: {role:Role}, need:Role[]){ return need.includes(user.role); }
export function canRead(user:{role:Role}, coll:string){ return hasRole(user, ["admin","shipping","warehouse","qa","viewer"]) && POLICY.read.includes(coll); }
export function canWrite(user:{role:Role}, coll:string){ return hasRole(user, ["admin","shipping","warehouse"]) && POLICY.write.includes(coll); }

/** Field mask: izni yoksa alanı kaldır */
export function fieldMask<T extends Record<string,any>>(user:{role:Role}, obj:T):T{
  const out:any = {...obj};
  for (const key in (POLICY.fields||{})){
    const [top,sub] = key.split(".");
    const roles = POLICY.fields![key];
    if (!hasRole(user, roles) && out[top]) delete out[top]?.[sub];
  }
  return out;
}
