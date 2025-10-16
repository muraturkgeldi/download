import { z } from "zod";
export const WoStepSchema = z.object({
  id: z.string(), name: z.string(),
  inputSku: z.string().optional(), outputSku: z.string(),
  stdQty: z.number().positive(),
});
export const WorkOrderSchema = z.object({
  id: z.string(),
  sku: z.string(),
  qty: z.number().positive(),
  status: z.enum(["open","in_progress","done","hold"]).default("open"),
  steps: z.array(WoStepSchema),
  currentIndex: z.number().min(0).default(0),
});
export type Wo = z.infer<typeof WorkOrderSchema>;
