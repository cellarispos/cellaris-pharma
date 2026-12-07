import { z } from "zod";
import { IdSchema, PaisaSchema } from "./common";

export const PackLevelSchema = z.object({
  unit: z.string().min(1),
  plural: z.string().min(1),
  holds: z.number().int().min(1)
});

export const DOSAGE_FORMS = ["tablet", "capsule", "syrup", "suspension", "injection", "inhaler", "cream", "drops", "sachet", "other"] as const;
export const DosageFormSchema = z.enum(DOSAGE_FORMS);

/** otc: sell freely · rx: prescription needed · controlled: Rx plus register entry (V2 records). */
export const ScheduleSchema = z.enum(["otc", "rx", "controlled"]);

export const MedicineSchema = z.object({
  id: IdSchema,
  brand: z.string().min(1).max(80),
  salt: z.string().min(1).max(160),
  strength: z.string().max(40),
  form: DosageFormSchema,
  company: z.string().max(80),
  ladder: z.array(PackLevelSchema).min(1).max(3),
  /** Printed retail price of one pack (top ladder level). */
  mrpPerPack: PaisaSchema,
  rack: z.string().max(20),
  schedule: ScheduleSchema,
  gtin: z.string().regex(/^\d{14}$/).optional(),
  reorderLevel: z.number().int().nonnegative(),
  isActive: z.boolean()
});

export const MedicineDraftSchema = MedicineSchema.omit({ id: true });

export type PackLevelDto = z.infer<typeof PackLevelSchema>;
export type DosageForm = z.infer<typeof DosageFormSchema>;
export type Schedule = z.infer<typeof ScheduleSchema>;
export type Medicine = z.infer<typeof MedicineSchema>;
export type MedicineDraft = z.infer<typeof MedicineDraftSchema>;
