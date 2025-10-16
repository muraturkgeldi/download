import { z } from "zod";

export const moveKinds = ["RCV", "ISSUE", "TRANSFER"] as const;
export type MoveKind = (typeof moveKinds)[number];

export const MovementSchema = z.object({
  kind: z.enum(moveKinds),
  sku: z.string().min(1, "SKU zorunlu"),
  qty: z.coerce.number().positive("Miktar > 0 olmalı"),
  uom: z.string().default("EA"),
  fromLoc: z.string().optional(),
  toLoc: z.string().optional(),
  lot: z.string().optional(),
  note: z.string().optional(),
});

export type MovementInput = z.infer<typeof MovementSchema>;
