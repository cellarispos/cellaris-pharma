import { describe, expect, it } from "vitest";
import { rupees } from "@shared/core/money";
import type { Medicine } from "@shared/contracts/medicine";
import { cartTotals, defaultUnitLevel, needsPrescription, priceLine } from "@renderer/modules/billing/cart-math";

const augmentin: Medicine = {
  id: "m1", brand: "Augmentin", strength: "625mg", salt: "Amoxicillin + Clavulanic acid", form: "tablet", company: "GSK",
  ladder: [{ unit: "box", plural: "boxes", holds: 10 }, { unit: "strip", plural: "strips", holds: 6 }, { unit: "tab", plural: "tabs", holds: 1 }],
  mrpPerPack: rupees(2280), rack: "A3", schedule: "rx", reorderLevel: 60, isActive: true
};
const calpol: Medicine = { ...augmentin, id: "m2", brand: "Calpol", form: "syrup", ladder: [{ unit: "btl", plural: "btl", holds: 1 }], mrpPerPack: rupees(420), schedule: "otc" };

describe("cart math", () => {
  it("prices strips and loose tabs from the box price", () => {
    expect(priceLine({ medicineId: "m1", unitLevel: 1, quantity: 2, discountPercent: 0 }, augmentin)).toMatchObject({ baseQuantity: 12, net: rupees(456) });
    expect(priceLine({ medicineId: "m1", unitLevel: 2, quantity: 3, discountPercent: 0 }, augmentin).net).toBe(rupees(114));
  });
  it("applies line discounts and totals the bill", () => {
    const lines = [
      priceLine({ medicineId: "m1", unitLevel: 1, quantity: 1, discountPercent: 10 }, augmentin),
      priceLine({ medicineId: "m2", unitLevel: 0, quantity: 2, discountPercent: 0 }, calpol)
    ];
    expect(cartTotals(lines)).toEqual({ items: 2, gross: rupees(1068), discount: rupees(22.8), total: rupees(1045.2) });
  });
  it("defaults to strips when the medicine has them", () => {
    expect(defaultUnitLevel(augmentin)).toBe(1);
    expect(defaultUnitLevel(calpol)).toBe(0);
  });
  it("flags Rx medicines", () => {
    expect(needsPrescription(augmentin)).toBe(true);
    expect(needsPrescription(calpol)).toBe(false);
  });
});
