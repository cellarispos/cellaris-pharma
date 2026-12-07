import { z } from "zod";
import { IdSchema, IsoDateSchema, PaisaSchema } from "./common";
import { PaymentMethodSchema } from "./sale";

export const BillLineSchema = z.object({
  medicineId: IdSchema,
  batchId: IdSchema,
  /** Base units sold. */
  quantity: z.number().int().positive(),
  /** Base units already returned against this line. */
  returned: z.number().int().nonnegative(),
  /** Net amount charged for the whole line after discount. */
  net: PaisaSchema
});

export const BillSchema = z.object({
  id: IdSchema,
  billNo: z.string(),
  date: IsoDateSchema,
  time: z.string(),
  customerId: IdSchema.nullable(),
  payment: PaymentMethodSchema,
  soldBy: z.string(),
  lines: z.array(BillLineSchema)
});

export const RETURN_REASONS = ["Unopened, not needed", "Wrong medicine given", "Doctor changed prescription", "Damaged pack"] as const;

export const CustomerReturnSchema = z.object({
  billId: IdSchema,
  lines: z.array(z.object({ batchId: IdSchema, quantity: z.number().int().positive() })).min(1),
  reason: z.enum(RETURN_REASONS),
  refundAs: z.enum(["cash", "reduce-baki"])
});

export const SupplierReturnSchema = z.object({
  supplierId: IdSchema,
  lines: z.array(z.object({ batchId: IdSchema, quantity: z.number().int().positive() })).min(1),
  reason: z.enum(["Near expiry", "Expired", "Damaged", "Wrong item supplied"])
});

export const ReturnResultSchema = z.object({ noteNo: z.string(), amount: PaisaSchema });

export type BillLine = z.infer<typeof BillLineSchema>;
export type Bill = z.infer<typeof BillSchema>;
export type ReturnReason = (typeof RETURN_REASONS)[number];
export type CustomerReturn = z.infer<typeof CustomerReturnSchema>;
export type SupplierReturn = z.infer<typeof SupplierReturnSchema>;
export type ReturnResult = z.infer<typeof ReturnResultSchema>;
