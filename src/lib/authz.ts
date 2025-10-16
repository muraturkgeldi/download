type Policy = { roles:Record<string,string[]>; users:Record<string,string[]> };
export function can(policy:Policy, uid:string, perm:string){
  const roles = policy.users[uid]||[];
  const perms = roles.flatMap(r=> policy.roles[r]||[]);
  if (perms.includes("*")) return true;
  if (perms.includes(perm)) return true;
  // namespace wildcard: "print:*"
  const [ns] = perm.split(":"); 
  return perms.includes(`${ns}:*`);
}
