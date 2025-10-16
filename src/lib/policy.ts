export type Rule = {
  id: string;
  when: { event: "receiving.confirm"|"picking.complete"|"putaway.complete"|"movement.post";
          cond?: { field:string; op:"<"|"=="|">"|">="|"<="|"!="; value:any }[] };
  then: { action: "block"|"warn"|"create_task"|"write_exception";
          params?: Record<string, any> };
  enabled?: boolean;
};

export function evalCond(obj:any, cond?:Rule["when"]["cond"]) {
  if (!cond?.length) return true;
  return cond.every(c=>{
    const val = c.field.split(".").reduce((o,k)=>o?.[k], obj);
    switch(c.op){
      case "<": return val < c.value;
      case ">": return val > c.value;
      case "<=": return val <= c.value;
      case ">=": return val >= c.value;
      case "==": return val == c.value;
      case "!=": return val != c.value;
      default: return false;
    }
  });
}
