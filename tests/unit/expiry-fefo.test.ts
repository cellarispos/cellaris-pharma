import { describe, expect, it } from "vitest";
import { describeDaysLeft, expiryBucket } from "@shared/pharmacy/expiry";
import { allocateFefo, type FefoBatch } from "@shared/pharmacy/fefo";

const TODAY = "2026-12-07";

describe("expiry", () => {
  it("buckets by days left", () => {
    expect(expiryBucket("2026-12-06", TODAY)).toBe("expired");
    expect(expiryBucket("2026-12-07", TODAY)).toBe("within30");
    expect(expiryBucket("2027-02-28", TODAY)).toBe("within90");
    expect(expiryBucket("2027-05-31", TODAY)).toBe("within180");
    expect(expiryBucket("2028-01-31", TODAY)).toBe("ok");
  });
  it("says it plainly", () => {
    expect(describeDaysLeft("2026-12-07", TODAY)).toBe("Expires today");
    expect(describeDaysLeft("2026-12-25", TODAY)).toBe("18 days");
  });
});

describe("FEFO", () => {
  const batches: FefoBatch[] = [
    { id: "late", expiry: "2027-06-30", receivedOn: "2026-10-02", quantity: 120, isSellable: true },
    { id: "soon", expiry: "2026-12-25", receivedOn: "2026-08-01", quantity: 24, isSellable: true },
    { id: "gone", expiry: "2026-11-30", receivedOn: "2026-05-01", quantity: 50, isSellable: true },
    { id: "held", expiry: "2026-12-20", receivedOn: "2026-07-01", quantity: 30, isSellable: false }
  ];
  it("takes the earliest sellable expiry first", () => {
    expect(allocateFefo(batches, 30, TODAY)).toEqual({ lines: [{ batchId: "soon", quantity: 24 }, { batchId: "late", quantity: 6 }], shortBy: 0 });
  });
  it("never sells expired or quarantined stock and reports the shortfall", () => {
    expect(allocateFefo(batches, 200, TODAY).shortBy).toBe(56);
  });
  it("rejects part units", () => {
    expect(() => allocateFefo(batches, 1.5, TODAY)).toThrow(RangeError);
  });
});
