import Decimal from "decimal.js";

/** Money is always an integer number of paisa (1 rupee = 100 paisa). Never do arithmetic on float rupees. */
export type Paisa = number;

export const PAISA_PER_RUPEE = 100;

const GROUPED = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const GROUPED_2DP = new Intl.NumberFormat("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function rupees(amount: number | string): Paisa {
  return new Decimal(amount).times(PAISA_PER_RUPEE).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function assertPaisa(value: Paisa): Paisa {
  if (!Number.isSafeInteger(value)) throw new RangeError(`Money must be whole paisa, got ${value}`);
  return value;
}

/** "Rs 48,350" for whole rupees, "Rs 33.50" when there are paisa. */
export function formatMoney(paisa: Paisa, options: { showSign?: boolean } = {}): string {
  const isNegative = paisa < 0;
  const abs = Math.abs(paisa);
  const body = abs % PAISA_PER_RUPEE === 0 ? GROUPED.format(abs / PAISA_PER_RUPEE) : GROUPED_2DP.format(abs / PAISA_PER_RUPEE);
  const sign = isNegative ? "−" : options.showSign && paisa > 0 ? "+" : "";
  return `${sign}Rs ${body}`;
}

/** Short form for chart axes: 48350 rupees → "48k". */
export function formatMoneyShort(paisa: Paisa): string {
  const r = paisa / PAISA_PER_RUPEE;
  if (Math.abs(r) >= 1_000_000) return `${new Decimal(r).dividedBy(1_000_000).toDecimalPlaces(1).toString()}M`;
  if (Math.abs(r) >= 1_000) return `${Math.round(r / 1_000)}k`;
  return String(Math.round(r));
}

/** price × quantity / divisor, rounded half-up to whole paisa. */
export function mulDiv(price: Paisa, quantity: number, divisor = 1): Paisa {
  return new Decimal(price).times(quantity).dividedBy(divisor).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

/** Percentage of an amount, e.g. a 10% discount, rounded to whole paisa. */
export function percentOf(amount: Paisa, percent: number): Paisa {
  return mulDiv(amount, percent, 100);
}

export function sumPaisa(values: readonly Paisa[]): Paisa {
  return values.reduce((total, v) => total + v, 0);
}
