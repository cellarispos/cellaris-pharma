import { z } from "zod";
import { IdSchema } from "./common";

export const StoreSettingsSchema = z.object({
  storeName: z.string().min(1).max(80),
  address: z.string().max(160),
  phone: z.string().max(20),
  drugLicenceNo: z.string().max(40),
  licenceExpiry: z.string(),
  ntn: z.string().max(20),
  receiptFooter: z.string().max(160),
  printUrduOnReceipt: z.boolean(),
  receiptPrinter: z.string(),
  labelPrinter: z.string(),
  paperWidth: z.enum(["58mm", "80mm"]),
  expiryWarnDays: z.number().int().min(7).max(365),
  allowLooseTablets: z.boolean(),
  maxDiscountPercent: z.number().min(0).max(100),
  backupFolder: z.string(),
  backupDaily: z.boolean()
});

export const StaffMemberSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  role: z.enum(["OWNER", "MANAGER", "SALESMAN"]),
  isActive: z.boolean(),
  lastSeen: z.string()
});

export type StoreSettings = z.infer<typeof StoreSettingsSchema>;
export type StaffMember = z.infer<typeof StaffMemberSchema>;
