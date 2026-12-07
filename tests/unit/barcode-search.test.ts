import { describe, expect, it } from "vitest";
import { parseGs1 } from "@shared/pharmacy/barcode-2d";
import { searchMedicines } from "@shared/pharmacy/medicine-search";

describe("GS1 DataMatrix", () => {
  it("reads the raw scanner string", () => {
    expect(parseGs1("]d201089600012345671727123110AG2455\u001d21SN99812")).toEqual({
      gtin: "08960001234567", expiry: "2027-12-31", batch: "AG2455", serial: "SN99812"
    });
  });
  it("reads the printed form and day 00 as month end", () => {
    expect(parseGs1("(01)08960001234567(17)270600(10)CP0811")).toEqual({
      gtin: "08960001234567", expiry: "2027-06-30", batch: "CP0811", serial: undefined
    });
  });
  it("rejects a plain EAN", () => {
    expect(parseGs1("8961234567890")).toBeNull();
  });
});

describe("medicine search", () => {
  const items = [
    { brand: "Augmentin", salt: "Amoxicillin + Clavulanic acid", strength: "625mg" },
    { brand: "Amoxil", salt: "Amoxicillin", strength: "500mg" },
    { brand: "Panadol", salt: "Paracetamol", strength: "500mg" }
  ];
  it("ranks brand prefix above salt match", () => {
    expect(searchMedicines(items, "amox").map((i) => i.brand)).toEqual(["Amoxil", "Augmentin"]);
  });
  it("finds by salt", () => {
    expect(searchMedicines(items, "paracet").map((i) => i.brand)).toEqual(["Panadol"]);
  });
});
