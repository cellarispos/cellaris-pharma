import { z } from "zod";
import { PaisaSchema } from "./common";

export const ReportRangeSchema = z.enum(["today", "7d", "30d", "month"]);

export const ReportSummarySchema = z.object({
  sales: PaisaSchema,
  bills: z.number().int(),
  profit: PaisaSchema,
  returns: PaisaSchema,
  byPayment: z.array(z.object({ method: z.string(), amount: PaisaSchema })),
  byStaff: z.array(z.object({ name: z.string(), sales: PaisaSchema, bills: z.number().int() })),
  topMedicines: z.array(z.object({ medicineId: z.string(), sales: PaisaSchema, profit: PaisaSchema, units: z.number().int() })),
  byCompany: z.array(z.object({ company: z.string(), sales: PaisaSchema, profit: PaisaSchema }))
});

export type ReportRange = z.infer<typeof ReportRangeSchema>;
export type ReportSummary = z.infer<typeof ReportSummarySchema>;
