import { z } from "zod";
import { IdSchema } from "./common";

export const ADJUST_REASONS = ["Count difference", "Damaged", "Expired - write off", "Lost / theft", "Found"] as const;

export const StockAdjustmentSchema = z.object({
  rack: z.string(),
  lines: z.array(z.object({ batchId: IdSchema, counted: z.number().int().nonnegative(), reason: z.enum(ADJUST_REASONS) })).min(1)
});

export type AdjustReason = (typeof ADJUST_REASONS)[number];
export type StockAdjustment = z.infer<typeof StockAdjustmentSchema>;
