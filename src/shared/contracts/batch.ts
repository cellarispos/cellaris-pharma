import { z } from "zod";
import { IdSchema, IsoDateSchema, PaisaSchema } from "./common";

export const BatchStatusSchema = z.enum(["sellable", "quarantine", "returned"]);

export const BatchSchema = z.object({
  id: IdSchema,
  medicineId: IdSchema,
  batchNo: z.string().min(1).max(20),
  expiry: IsoDateSchema,
  receivedOn: IsoDateSchema,
  /** Stock in base units (tabs, ml bottles…). */
  quantity: z.number().int().nonnegative(),
  costPerPack: PaisaSchema,
  mrpPerPack: PaisaSchema,
  supplierId: IdSchema,
  status: BatchStatusSchema
});

export const MovementKindSchema = z.enum(["received", "sold", "customer-return", "supplier-return", "adjustment", "expired"]);

export const StockMovementSchema = z.object({
  id: IdSchema,
  batchId: IdSchema,
  kind: MovementKindSchema,
  /** Signed base units: + in, − out. */
  delta: z.number().int(),
  at: z.string(),
  by: z.string(),
  note: z.string()
});

export type BatchStatus = z.infer<typeof BatchStatusSchema>;
export type Batch = z.infer<typeof BatchSchema>;
export type MovementKind = z.infer<typeof MovementKindSchema>;
export type StockMovement = z.infer<typeof StockMovementSchema>;
