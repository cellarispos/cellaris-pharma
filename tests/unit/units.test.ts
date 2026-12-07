import { describe, expect, it } from "vitest";
import { baseUnitsPer, describeQuantity, isValidLadder, priceForBaseUnits, toBaseUnits, unitPrice, type PackLadder } from "@shared/pharmacy/units";

const AUGMENTIN: PackLadder = [
  { unit: "box", plural: "boxes", holds: 10 },
  { unit: "strip", plural: "strips", holds: 6 },
  { unit: "tab", plural: "tabs", holds: 1 }
];

describe("pack units", () => {
  it("validates ladders", () => {
    expect(isValidLadder(AUGMENTIN)).toBe(true);
    expect(isValidLadder([{ unit: "box", plural: "boxes", holds: 10 }])).toBe(false);
  });
  it("converts to base units", () => {
    expect(baseUnitsPer(AUGMENTIN, 0)).toBe(60);
    expect(toBaseUnits(AUGMENTIN, 2, 1)).toBe(12);
  });
  it("describes stock largest unit first", () => {
    expect(describeQuantity(AUGMENTIN, 43)).toBe("7 strips 1 tab");
    expect(describeQuantity(AUGMENTIN, 126)).toBe("2 boxes 1 strip");
    expect(describeQuantity(AUGMENTIN, 0)).toBe("0 tabs");
  });
  it("prices loose units from the pack price", () => {
    expect(unitPrice(AUGMENTIN, 228_000, 1)).toBe(22_800);
    expect(unitPrice(AUGMENTIN, 228_000, 2)).toBe(3_800);
    expect(priceForBaseUnits(AUGMENTIN, 228_000, 7)).toBe(26_600);
  });
});
