import { baseUnitsPer, type PackLadder } from "./units";

export interface ReorderInput {
  readonly ladder: PackLadder;
  /** Base units in sellable stock. */
  readonly inStock: number;
  /** Base units sold over `salesDays`. */
  readonly soldUnits: number;
  readonly salesDays: number;
  /** Days of stock to hold after the order arrives. */
  readonly targetDays: number;
  /** Days the distributor takes to deliver. */
  readonly leadDays: number;
}

export interface ReorderAdvice {
  readonly soldPerDay: number;
  readonly daysOfCover: number;
  readonly suggestPacks: number;
}

const NO_SALES_COVER = Number.POSITIVE_INFINITY;

/** Whole packs to order so stock covers lead time + target days at the recent selling rate. */
export function reorderAdvice(i: ReorderInput): ReorderAdvice {
  const soldPerDay = i.salesDays > 0 ? i.soldUnits / i.salesDays : 0;
  const daysOfCover = soldPerDay > 0 ? i.inStock / soldPerDay : NO_SALES_COVER;
  const needed = Math.max(0, soldPerDay * (i.leadDays + i.targetDays) - i.inStock);
  const perPack = baseUnitsPer(i.ladder, 0);
  return { soldPerDay, daysOfCover, suggestPacks: Math.ceil(needed / perPack) };
}
