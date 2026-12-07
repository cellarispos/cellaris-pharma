import { percentOf, sumPaisa, type Paisa } from "@shared/core/money";
import type { Medicine } from "@shared/contracts/medicine";
import { priceForBaseUnits, toBaseUnits } from "@shared/pharmacy/units";

export interface CartLine {
  readonly medicineId: string;
  /** Ladder level the quantity is counted in: 0 = pack (box/btl), 1 = strip, 2 = tab. */
  readonly unitLevel: number;
  readonly quantity: number;
  readonly discountPercent: number;
}

export interface PricedLine extends CartLine {
  readonly medicine: Medicine;
  readonly baseQuantity: number;
  readonly gross: Paisa;
  readonly discount: Paisa;
  readonly net: Paisa;
}

export function priceLine(line: CartLine, medicine: Medicine): PricedLine {
  const baseQuantity = toBaseUnits(medicine.ladder, line.quantity, line.unitLevel);
  const gross = priceForBaseUnits(medicine.ladder, medicine.mrpPerPack, baseQuantity);
  const discount = percentOf(gross, line.discountPercent);
  return { ...line, medicine, baseQuantity, gross, discount, net: gross - discount };
}

export interface CartTotals { readonly items: number; readonly gross: Paisa; readonly discount: Paisa; readonly total: Paisa; }

export function cartTotals(lines: readonly PricedLine[]): CartTotals {
  return {
    items: lines.length,
    gross: sumPaisa(lines.map((l) => l.gross)),
    discount: sumPaisa(lines.map((l) => l.discount)),
    total: sumPaisa(lines.map((l) => l.net))
  };
}

/** Default selling unit: strip for strip-packed medicines (how most Pakistani counters sell), else the pack. */
export function defaultUnitLevel(medicine: Medicine): number {
  return medicine.ladder.length >= 2 ? 1 : 0;
}

export function needsPrescription(medicine: Medicine): boolean {
  return medicine.schedule !== "otc";
}
