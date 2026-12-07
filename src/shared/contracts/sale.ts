import { z } from "zod";
import { IdSchema, PaisaSchema } from "./common";

export const PaymentMethodSchema = z.enum(["cash", "card", "easypaisa", "jazzcash", "credit"]);

export const SaleLineDraftSchema = z.object({
  medicineId: IdSchema,
  /** Base units sold; batches are picked FEFO by the main process. */
  quantity: z.number().int().positive(),
  unitLevel: z.number().int().min(0).max(2),
  discountPercent: z.number().min(0).max(100)
});

export const SaleDraftSchema = z.object({
  lines: z.array(SaleLineDraftSchema).min(1),
  customerId: IdSchema.nullable(),
  payment: PaymentMethodSchema,
  tendered: PaisaSchema,
  prescriptionRef: z.string().max(60).optional()
});

export const SaleReceiptSchema = z.object({
  id: IdSchema,
  billNo: z.string(),
  total: PaisaSchema,
  change: PaisaSchema,
  at: z.string()
});

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
export type SaleLineDraft = z.infer<typeof SaleLineDraftSchema>;
export type SaleDraft = z.infer<typeof SaleDraftSchema>;
export type SaleReceipt = z.infer<typeof SaleReceiptSchema>;
