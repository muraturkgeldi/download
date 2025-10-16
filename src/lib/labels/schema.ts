import { z } from "zod";

export const TemplateMeta = z.object({
  name: z.string().min(1),
  version: z.number().int().positive(),
  lang: z.enum(["PPLB","PPLA","TSPL"]).default("PPLB"),
  body: z.string().min(1),
  vars: z.array(z.string()).default([]),
  required: z.array(z.string()).default([]),
  isDefault: z.boolean().default(false),
  exampleVars: z.record(z.any()).default({})
});
export type TemplateMeta = z.infer<typeof TemplateMeta>;

export function validateTemplateMeta(obj:any){
  return TemplateMeta.safeParse(obj);
}

export function validateTemplatePayload(required: string[], data: Record<string,any>){
  const missing = required.filter(k => data[k]===undefined || data[k]==="" || data[k]===null);
  return { ok: missing.length===0, missing };
}
