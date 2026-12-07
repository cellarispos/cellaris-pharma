import { describe, expect, it } from "vitest";
import { addDays, daysBetween, endOfMonth, formatWeekdayDayMonth, todayPkt } from "@shared/core/time";

describe("PKT time", () => {
  it("rolls to the next day at 19:00 UTC", () => {
    expect(todayPkt(new Date("2026-12-06T18:59:00Z"))).toBe("2026-12-06");
    expect(todayPkt(new Date("2026-12-06T19:00:00Z"))).toBe("2026-12-07");
  });
  it("counts and adds days across months", () => {
    expect(daysBetween("2026-12-07", "2027-01-06")).toBe(30);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("knows month ends, leap years included", () => {
    expect(endOfMonth(2028, 2)).toBe("2028-02-29");
    expect(endOfMonth(2026, 12)).toBe("2026-12-31");
  });
  it("names the weekday", () => {
    expect(formatWeekdayDayMonth("2026-12-07")).toBe("Mon 7 Dec");
  });
});
