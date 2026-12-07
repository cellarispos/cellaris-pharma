import { z } from "zod";
import { IdSchema, IsoDateSchema, PaisaSchema } from "./common";

export const SupplierSchema = z.object({
  id: IdSchema,
  name: z.string().min(1).max(80),
  shortCode: z.string().min(1).max(3),
  rep: z.string().max(80),
  phone: z.string().max(20),
  creditDays: z.number().int().nonnegative(),
  balance: PaisaSchema,
  nextDue: z.object({ amount: PaisaSchema, on: IsoDateSchema }).nullable()
});

export const CustomerSchema = z.object({
  id: IdSchema,
  name: z.string().min(1).max(80),
  phone: z.string().max(20),
  balance: PaisaSchema,
  oldestDueOn: IsoDateSchema.nullable(),
  creditLimit: PaisaSchema
});

export type Supplier = z.infer<typeof SupplierSchema>;
export type Customer = z.infer<typeof CustomerSchema>;
