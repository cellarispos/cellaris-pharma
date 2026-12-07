import { z } from "zod";
import { IsoDateSchema, PaisaSchema } from "./common";

export const DailySalesSchema = z.object({ date: IsoDateSchema, total: PaisaSchema, bills: z.number().int().nonnegative() });

export const DashboardSummarySchema = z.object({
  today: IsoDateSchema,
  salesToday: PaisaSchema,
  billsToday: z.number().int().nonnegative(),
  salesSameDayLastWeek: PaisaSchema,
  expiring90Value: PaisaSchema,
  expiring90Batches: z.number().int().nonnegative(),
  supplierDue7Days: PaisaSchema,
  supplierDueCount: z.number().int().nonnegative(),
  customerCredit: PaisaSchema,
  customersOver30Days: z.number().int().nonnegative(),
  customersWithCredit: z.number().int().nonnegative()
});

export type DailySales = z.infer<typeof DailySalesSchema>;
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;
