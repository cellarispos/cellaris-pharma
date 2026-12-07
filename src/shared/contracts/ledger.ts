import { z } from "zod";
import { IdSchema, IsoDateSchema, PaisaSchema } from "./common";

/** One line of a supplier or customer account. `debit` raises what is owed, `credit` lowers it. */
export const LedgerEntrySchema = z.object({
  id: IdSchema,
  date: IsoDateSchema,
  kind: z.enum(["bill", "payment", "return", "opening"]),
  description: z.string(),
  debit: PaisaSchema,
  credit: PaisaSchema,
  balance: z.number().int()
});

export const PaymentInputSchema = z.object({
  partyId: IdSchema,
  amount: PaisaSchema.refine((v) => v > 0, "Enter an amount"),
  method: z.enum(["cash", "bank", "cheque", "easypaisa", "jazzcash"]),
  note: z.string().max(120)
});

export const RateRowSchema = z.object({
  medicineId: IdSchema,
  thisSupplier: PaisaSchema,
  bestOther: PaisaSchema.nullable(),
  bestOtherSupplierId: IdSchema.nullable(),
  lastChangePercent: z.number()
});

export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;
export type PaymentInput = z.infer<typeof PaymentInputSchema>;
export type RateRow = z.infer<typeof RateRowSchema>;
