import { mulDiv, type Paisa } from "../core/money";

/**
 * How a medicine is packed, largest unit first. Each level says how many of the NEXT level it holds;
 * the last level is the base unit and holds 1. Stock is always counted in base units.
 *   Augmentin: box (holds 10 strips) → strip (holds 6 tabs) → tab
 *   Calpol syrup: btl (base unit)
 */
export interface PackLevel {
  readonly unit: string;
  readonly plural: string;
  readonly holds: number;
}

export type PackLadder = readonly PackLevel[];

export function isValidLadder(ladder: PackLadder): boolean {
  if (ladder.length === 0) return false;
  const isBaseOne = ladder[ladder.length - 1].holds === 1;
  return isBaseOne && ladder.every((level) => Number.isInteger(level.holds) && level.holds >= 1);
}

/** Base units in one of `ladder[levelIndex]`. */
export function baseUnitsPer(ladder: PackLadder, levelIndex: number): number {
  let total = 1;
  for (let i = levelIndex; i < ladder.length - 1; i++) total *= ladder[i].holds;
  return total;
}

export function toBaseUnits(ladder: PackLadder, quantity: number, levelIndex: number): number {
  return quantity * baseUnitsPer(ladder, levelIndex);
}

function label(level: PackLevel, count: number): string {
  return `${count} ${count === 1 ? level.unit : level.plural}`;
}

/** Largest units first, zero levels skipped: 43 tabs of a box of 10 strips × 6 tabs → "7 strips 1 tab". */
export function describeQuantity(ladder: PackLadder, baseQuantity: number): string {
  if (baseQuantity === 0) return label(ladder[ladder.length - 1], 0);
  const parts: string[] = [];
  let rest = baseQuantity;
  ladder.forEach((level, i) => {
    const per = baseUnitsPer(ladder, i);
    const count = Math.floor(rest / per);
    rest -= count * per;
    if (count > 0) parts.push(label(level, count));
  });
  return parts.join(" ");
}

/** Price of one `ladder[levelIndex]` when the pack (top level) costs `packPrice`, rounded to paisa. */
export function unitPrice(ladder: PackLadder, packPrice: Paisa, levelIndex: number): Paisa {
  return mulDiv(packPrice, baseUnitsPer(ladder, levelIndex), baseUnitsPer(ladder, 0));
}

/** Line total for `baseQuantity` base units, priced from the pack price so loose sales never drift. */
export function priceForBaseUnits(ladder: PackLadder, packPrice: Paisa, baseQuantity: number): Paisa {
  return mulDiv(packPrice, baseQuantity, baseUnitsPer(ladder, 0));
}
