import { z } from "zod";
import { IdSchema, IsoDateSchema } from "./common";

export const RxEntrySchema = z.object({
  id: IdSchema,
  date: IsoDateSchema,
  billNo: z.string(),
  patient: z.string(),
  doctor: z.string(),
  slipRef: z.string(),
  medicineId: IdSchema,
  batchNo: z.string(),
  quantity: z.number().int().positive(),
  isControlled: z.boolean()
});

export const ReorderRowSchema = z.object({
  medicineId: IdSchema,
  inStock: z.number().int(),
  soldPerDay: z.number(),
  daysOfCover: z.number(),
  suggestPacks: z.number().int(),
  supplierId: IdSchema,
  costPerPack: z.number().int()
});

export const ImportColumnSchema = z.object({ source: z.string(), sample: z.string(), target: z.string() });

export type RxEntry = z.infer<typeof RxEntrySchema>;
export type ReorderRow = z.infer<typeof ReorderRowSchema>;
export type ImportColumn = z.infer<typeof ImportColumnSchema>;
