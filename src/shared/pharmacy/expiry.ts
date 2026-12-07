import { daysBetween, type IsoDate } from "../core/time";

export type ExpiryBucket = "expired" | "within30" | "within90" | "within180" | "ok";

export const EXPIRY_WINDOWS = { soon: 30, watch: 90, plan: 180 } as const;

export function daysToExpiry(expiry: IsoDate, today: IsoDate): number {
  return daysBetween(today, expiry);
}

/** A batch is sellable through its expiry date and expired the day after. */
export function expiryBucket(expiry: IsoDate, today: IsoDate): ExpiryBucket {
  const days = daysToExpiry(expiry, today);
  if (days < 0) return "expired";
  if (days <= EXPIRY_WINDOWS.soon) return "within30";
  if (days <= EXPIRY_WINDOWS.watch) return "within90";
  if (days <= EXPIRY_WINDOWS.plan) return "within180";
  return "ok";
}

export function isExpired(expiry: IsoDate, today: IsoDate): boolean {
  return daysToExpiry(expiry, today) < 0;
}

/** Plain words for the counter: "Expired", "18 days", "Dec 2027" is left to the caller. */
export function describeDaysLeft(expiry: IsoDate, today: IsoDate): string {
  const days = daysToExpiry(expiry, today);
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  return days === 1 ? "1 day" : `${days} days`;
}
