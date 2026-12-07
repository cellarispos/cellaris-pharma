import { describe, expect, it } from "vitest";
import { closingBalance, runningBalances } from "@shared/core/ledger";
import { guessField, guessMapping } from "@shared/pharmacy/import-mapping";
import { reorderAdvice } from "@shared/pharmacy/reorder";
import { countDifference, countState } from "@shared/pharmacy/stock-count";

describe("ledger", () => {
  const moves = [{ debit: 5000, credit: 0 }, { debit: 0, credit: 2000 }, { debit: 1500, credit: 0 }];
  it("keeps a running balance", () => {
    expect(runningBalances(moves, 1000)).toEqual([6000, 4000, 5500]);
    expect(closingBalance(moves)).toBe(4500);
  });
});

describe("reorder", () => {
  const ladder = [{ unit: "box", plural: "boxes", holds: 10 }, { unit: "strip", plural: "strips", holds: 10 }, { unit: "tab", plural: "tabs", holds: 1 }];
  it("orders whole packs for lead time plus target days", () => {
    expect(reorderAdvice({ ladder, inStock: 60, soldUnits: 300, salesDays: 30, targetDays: 14, leadDays: 2 })).toEqual({ soldPerDay: 10, daysOfCover: 6, suggestPacks: 1 });
  });
  it("suggests nothing when stock covers the period or nothing sells", () => {
    expect(reorderAdvice({ ladder, inStock: 500, soldUnits: 300, salesDays: 30, targetDays: 14, leadDays: 2 }).suggestPacks).toBe(0);
    expect(reorderAdvice({ ladder, inStock: 0, soldUnits: 0, salesDays: 30, targetDays: 14, leadDays: 2 }).daysOfCover).toBe(Infinity);
  });
});

describe("stock count", () => {
  it("classifies and signs the difference", () => {
    expect(countState({ system: 10, counted: null })).toBe("pending");
    expect(countState({ system: 10, counted: 8 })).toBe("short");
    expect(countDifference({ system: 10, counted: 12 })).toBe(2);
  });
});

describe("import mapping", () => {
  it("recognises common headers from old pharmacy software", () => {
    expect(guessField("Item Name")).toBe("brand");
    expect(guessField("Generic")).toBe("salt");
    expect(guessField("Exp. Date")).toBe("expiry");
    expect(guessField("T.P")).toBe("mrp");
    expect(guessMapping(["Product", "Description", "Qty"])).toEqual(["brand", "skip", "quantity"]);
  });
});
