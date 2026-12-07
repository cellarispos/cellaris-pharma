import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyShort, mulDiv, percentOf, rupees } from "@shared/core/money";

describe("money", () => {
  it("converts rupees to whole paisa without float drift", () => {
    expect(rupees("33.50")).toBe(3350);
    expect(rupees(0.1 + 0.2)).toBe(30);
  });
  it("formats whole rupees without decimals and paisa with two", () => {
    expect(formatMoney(4_835_000)).toBe("Rs 48,350");
    expect(formatMoney(3350)).toBe("Rs 33.50");
    expect(formatMoney(-2_000_00)).toBe("−Rs 2,000");
    expect(formatMoney(500, { showSign: true })).toBe("+Rs 5");
  });
  it("rounds products half-up to paisa", () => {
    expect(mulDiv(33_500, 1, 6)).toBe(5583);
    expect(percentOf(1_000, 12.5)).toBe(125);
  });
  it("shortens axis labels", () => {
    expect(formatMoneyShort(4_000_000)).toBe("40k");
    expect(formatMoneyShort(280_000_000)).toBe("2.8M");
  });
});
