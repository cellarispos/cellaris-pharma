import type { IsoDate } from "../core/time";
import { isExpired } from "./expiry";

/** What FEFO needs to know about a batch. */
export interface FefoBatch {
  readonly id: string;
  readonly expiry: IsoDate;
  readonly receivedOn: IsoDate;
  readonly quantity: number;
  readonly isSellable: boolean;
}

export interface FefoLine {
  readonly batchId: string;
  readonly quantity: number;
}

export interface FefoAllocation {
  readonly lines: readonly FefoLine[];
  /** Base units that could not be covered by sellable stock. */
  readonly shortBy: number;
}

/** Sellable, unexpired batches in the order they should leave the shelf: first expiry first, then oldest receipt. */
export function fefoOrder<T extends FefoBatch>(batches: readonly T[], today: IsoDate): T[] {
  return batches
    .filter((b) => b.isSellable && b.quantity > 0 && !isExpired(b.expiry, today))
    .sort((a, b) => a.expiry.localeCompare(b.expiry) || a.receivedOn.localeCompare(b.receivedOn) || a.id.localeCompare(b.id));
}

/** Take `needed` base units First-Expiry-First-Out. Never sells an expired or quarantined batch. */
export function allocateFefo(batches: readonly FefoBatch[], needed: number, today: IsoDate): FefoAllocation {
  if (!Number.isInteger(needed) || needed < 0) throw new RangeError(`Quantity must be a whole number of base units, got ${needed}`);
  const lines: FefoLine[] = [];
  let remaining = needed;
  for (const batch of fefoOrder(batches, today)) {
    if (remaining === 0) break;
    const take = Math.min(batch.quantity, remaining);
    lines.push({ batchId: batch.id, quantity: take });
    remaining -= take;
  }
  return { lines, shortBy: remaining };
}
