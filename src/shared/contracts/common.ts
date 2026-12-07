import { z } from "zod";

export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
export const PaisaSchema = z.number().int().nonnegative();
export const IdSchema = z.string().min(1);
