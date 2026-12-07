import { rupees } from "@shared/core/money";
import { addDays, todayPkt, type IsoDate } from "@shared/core/time";
import type { Batch } from "@shared/contracts/batch";
import type { DailySales } from "@shared/contracts/dashboard";
import type { Medicine, PackLevelDto } from "@shared/contracts/medicine";
import type { Customer, Supplier } from "@shared/contracts/party";

/** Sample data for the frontend phase. Dates are relative to today so expiry views stay meaningful. */
export const TODAY: IsoDate = todayPkt();
const on = (days: number): IsoDate => addDays(TODAY, days);

const BOX_STRIP_TAB = (strips: number, tabs: number): PackLevelDto[] => [
  { unit: "box", plural: "boxes", holds: strips },
  { unit: "strip", plural: "strips", holds: tabs },
  { unit: "tab", plural: "tabs", holds: 1 }
];
const BOX_STRIP_CAP = (strips: number, caps: number): PackLevelDto[] => [
  { unit: "box", plural: "boxes", holds: strips },
  { unit: "strip", plural: "strips", holds: caps },
  { unit: "cap", plural: "caps", holds: 1 }
];
const SINGLE = (unit: string, plural: string): PackLevelDto[] => [{ unit, plural, holds: 1 }];

type Seed = Omit<Medicine, "id" | "isActive" | "gtin"> & { gtin?: string };
const med = (id: string, m: Seed): Medicine => ({ id, isActive: true, ...m });

export const MEDICINES: Medicine[] = [
  med("m-augmentin", { brand: "Augmentin", strength: "625mg", salt: "Amoxicillin + Clavulanic acid", form: "tablet", company: "GSK", ladder: BOX_STRIP_TAB(10, 6), mrpPerPack: rupees(2280), rack: "A3", schedule: "rx", reorderLevel: 60, gtin: "08960001234567" }),
  med("m-amclav", { brand: "Amclav", strength: "625mg", salt: "Amoxicillin + Clavulanic acid", form: "tablet", company: "Hilton", ladder: BOX_STRIP_TAB(10, 6), mrpPerPack: rupees(1690), rack: "A3", schedule: "rx", reorderLevel: 60 }),
  med("m-amoxil", { brand: "Amoxil", strength: "500mg", salt: "Amoxicillin", form: "capsule", company: "GSK", ladder: BOX_STRIP_CAP(10, 10), mrpPerPack: rupees(1450), rack: "A2", schedule: "rx", reorderLevel: 100 }),
  med("m-panadol", { brand: "Panadol", strength: "500mg", salt: "Paracetamol", form: "tablet", company: "GSK", ladder: BOX_STRIP_TAB(20, 10), mrpPerPack: rupees(440), rack: "B1", schedule: "otc", reorderLevel: 200 }),
  med("m-calpol", { brand: "Calpol", strength: "120ml", salt: "Paracetamol", form: "syrup", company: "GSK", ladder: SINGLE("btl", "btl"), mrpPerPack: rupees(420), rack: "C2", schedule: "otc", reorderLevel: 12 }),
  med("m-risek", { brand: "Risek", strength: "20mg", salt: "Omeprazole", form: "capsule", company: "Getz", ladder: BOX_STRIP_CAP(2, 7), mrpPerPack: rupees(1320), rack: "B4", schedule: "rx", reorderLevel: 28 }),
  med("m-brufen", { brand: "Brufen", strength: "400mg", salt: "Ibuprofen", form: "tablet", company: "Abbott", ladder: BOX_STRIP_TAB(10, 10), mrpPerPack: rupees(850), rack: "B2", schedule: "otc", reorderLevel: 100 }),
  med("m-glucophage", { brand: "Glucophage", strength: "500mg", salt: "Metformin", form: "tablet", company: "Merck", ladder: BOX_STRIP_TAB(5, 10), mrpPerPack: rupees(310), rack: "D1", schedule: "rx", reorderLevel: 100 }),
  med("m-nexum", { brand: "Nexum", strength: "40mg", salt: "Esomeprazole", form: "tablet", company: "Getz", ladder: BOX_STRIP_TAB(2, 7), mrpPerPack: rupees(980), rack: "B4", schedule: "rx", reorderLevel: 28 }),
  med("m-ors", { brand: "ORS", strength: "Sachet", salt: "Oral rehydration salts", form: "sachet", company: "Searle", ladder: SINGLE("pc", "pcs"), mrpPerPack: rupees(45), rack: "E1", schedule: "otc", reorderLevel: 40 }),
  med("m-ventolin", { brand: "Ventolin", strength: "Inhaler", salt: "Salbutamol", form: "inhaler", company: "GSK", ladder: SINGLE("pc", "pcs"), mrpPerPack: rupees(570), rack: "C4", schedule: "rx", reorderLevel: 6 }),
  med("m-xanax", { brand: "Xanax", strength: "0.5mg", salt: "Alprazolam", form: "tablet", company: "Pfizer", ladder: BOX_STRIP_TAB(3, 10), mrpPerPack: rupees(230), rack: "Locked", schedule: "controlled", reorderLevel: 30 }),
  med("m-flagyl", { brand: "Flagyl", strength: "400mg", salt: "Metronidazole", form: "tablet", company: "Sanofi", ladder: BOX_STRIP_TAB(20, 10), mrpPerPack: rupees(610), rack: "A1", schedule: "rx", reorderLevel: 100 }),
  med("m-softin", { brand: "Softin", strength: "10mg", salt: "Loratadine", form: "tablet", company: "Hilton", ladder: BOX_STRIP_TAB(1, 10), mrpPerPack: rupees(190), rack: "B3", schedule: "otc", reorderLevel: 20 })
];

let batchSeq = 0;
const batch = (medicineId: string, batchNo: string, expiryInDays: number, quantity: number, costPerPack: number, mrpPerPack: number, supplierId: string, status: Batch["status"] = "sellable"): Batch => ({
  id: `b-${++batchSeq}`, medicineId, batchNo, expiry: on(expiryInDays), receivedOn: on(-60 - batchSeq * 3), quantity,
  costPerPack: rupees(costPerPack), mrpPerPack: rupees(mrpPerPack), supplierId, status
});

export const BATCHES: Batch[] = [
  batch("m-augmentin", "AG2391", 18, 240, 1905, 2280, "s-premier"),
  batch("m-augmentin", "AG2455", 205, 120, 1905, 2280, "s-premier"),
  batch("m-amclav", "AC7781", 320, 180, 1390, 1690, "s-city"),
  batch("m-amoxil", "AX1192", 410, 300, 1200, 1450, "s-muller"),
  batch("m-panadol", "PN4471", 250, 30, 360, 440, "s-premier"),
  batch("m-calpol", "CP0702", -7, 18, 352, 420, "s-muller", "quarantine"),
  batch("m-calpol", "CP0811", 27, 22, 352, 420, "s-muller"),
  batch("m-calpol", "CP0930", 300, 36, 346, 420, "s-muller"),
  batch("m-risek", "RK7720", 41, 126, 1150, 1320, "s-getz"),
  batch("m-brufen", "BF1934", 63, 150, 680, 850, "s-ibrahim"),
  batch("m-brufen", "BF2011", 640, 490, 680, 850, "s-ibrahim"),
  batch("m-glucophage", "GL5530", 380, 10, 250, 310, "s-city"),
  batch("m-nexum", "NX3302", 290, 28, 820, 980, "s-getz"),
  batch("m-ors", "OR0042", 500, 8, 34, 45, "s-city"),
  batch("m-ventolin", "VT5502", 84, 6, 470, 570, "s-premier"),
  batch("m-xanax", "XN0915", 480, 90, 190, 230, "s-premier"),
  batch("m-flagyl", "FL6610", 150, 400, 490, 610, "s-ibrahim"),
  batch("m-softin", "SF2201", 530, 60, 150, 190, "s-city")
];

export const SUPPLIERS: Supplier[] = [
  { id: "s-premier", name: "Premier Distributors", shortCode: "PD", rep: "Imran · visits Mondays", phone: "0300-0000000", creditDays: 15, balance: rupees(148_300), nextDue: { amount: rupees(72_500), on: on(2) } },
  { id: "s-muller", name: "Muller & Phipps", shortCode: "MP", rep: "Bilal · visits Tuesdays", phone: "0300-0000000", creditDays: 15, balance: rupees(96_200), nextDue: { amount: rupees(54_000), on: on(3) } },
  { id: "s-ibrahim", name: "Ibrahim Pharma", shortCode: "IP", rep: "Usman · visits Thursdays", phone: "0300-0000000", creditDays: 21, balance: rupees(61_000), nextDue: { amount: rupees(38_500), on: on(5) } },
  { id: "s-city", name: "City Medicos", shortCode: "CM", rep: "Local wholesaler", phone: "0300-0000000", creditDays: 7, balance: rupees(44_100), nextDue: { amount: rupees(20_000), on: on(6) } },
  { id: "s-getz", name: "Getz Direct", shortCode: "GD", rep: "Company direct", phone: "0300-0000000", creditDays: 0, balance: 0, nextDue: null }
];

export const CUSTOMERS: Customer[] = [
  { id: "c-naseer", name: "Haji Naseer", phone: "0300-0000000", balance: rupees(9_850), oldestDueOn: on(-46), creditLimit: rupees(15_000) },
  { id: "c-farah", name: "Farah Bibi", phone: "0300-0000000", balance: rupees(6_200), oldestDueOn: on(-34), creditLimit: rupees(10_000) },
  { id: "c-zahid", name: "Zahid (shop no. 4)", phone: "0300-0000000", balance: rupees(4_400), oldestDueOn: on(-12), creditLimit: rupees(8_000) },
  { id: "c-saima", name: "Saima Akhtar", phone: "0300-0000000", balance: rupees(2_150), oldestDueOn: on(-5), creditLimit: rupees(5_000) }
];

const TREND: ReadonlyArray<readonly [number, number]> = [
  [39_800, 112], [41_200, 117], [38_900, 110], [45_100, 121], [33_700, 98], [51_600, 135], [42_900, 119],
  [43_350, 118], [44_900, 124], [40_850, 109], [49_550, 131], [36_400, 102], [55_000, 132], [48_350, 126]
];

export const SALES_TREND: DailySales[] = TREND.map(([total, bills], i) => ({ date: on(i - (TREND.length - 1)), total: rupees(total), bills }));
