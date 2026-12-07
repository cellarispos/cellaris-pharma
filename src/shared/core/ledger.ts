import type { Paisa } from "./money";

export interface LedgerMove {
  readonly debit: Paisa;
  readonly credit: Paisa;
}

/** Running balance after each entry, oldest first. Positive = they owe / we owe, by ledger side. */
export function runningBalances(entries: readonly LedgerMove[], opening: Paisa = 0): Paisa[] {
  let balance = opening;
  return entries.map((e) => (balance += e.debit - e.credit));
}

export function closingBalance(entries: readonly LedgerMove[], opening: Paisa = 0): Paisa {
  return entries.reduce((b, e) => b + e.debit - e.credit, opening);
}
