import { rupees, type Paisa } from "@shared/core/money";
import { addDays, type IsoDate } from "@shared/core/time";
import type { Bill } from "@shared/contracts/bill";
import type { LedgerEntry } from "@shared/contracts/ledger";
import type { RxEntry } from "@shared/contracts/records";
import type { StaffMember, StoreSettings } from "@shared/contracts/settings";
import { runningBalances } from "@shared/core/ledger";
import { BATCHES, TODAY } from "./seed";

const on = (days: number): IsoDate => addDays(TODAY, days);

function batchId(batchNo: string): string {
  const found = BATCHES.find((b) => b.batchNo === batchNo);
  if (!found) throw new Error(`Seed batch ${batchNo} missing`);
  return found.id;
}

const line = (medicineId: string, batchNo: string, quantity: number, net: number) => ({ medicineId, batchId: batchId(batchNo), quantity, returned: 0, net: rupees(net) });

export const BILLS: Bill[] = [
  { id: "bill-10412", billNo: "B-10412", date: TODAY, time: "11:42", customerId: null, payment: "cash", soldBy: "Ahmed", lines: [line("m-augmentin", "AG2391", 12, 456), line("m-panadol", "PN4471", 20, 44)] },
  { id: "bill-10408", billNo: "B-10408", date: TODAY, time: "10:15", customerId: "c-naseer", payment: "credit", soldBy: "Ahmed", lines: [line("m-glucophage", "GL5530", 50, 310), line("m-risek", "RK7720", 14, 660)] },
  { id: "bill-10391", billNo: "B-10391", date: on(-2), time: "17:02", customerId: null, payment: "cash", soldBy: "Ahmed", lines: [line("m-augmentin", "AG2455", 6, 228), line("m-calpol", "CP0811", 1, 420), line("m-brufen", "BF1934", 10, 85)] },
  { id: "bill-10377", billNo: "B-10377", date: on(-3), time: "20:31", customerId: "c-farah", payment: "credit", soldBy: "Bilal", lines: [line("m-ventolin", "VT5502", 1, 570), line("m-softin", "SF2201", 10, 190)] },
  { id: "bill-10360", billNo: "B-10360", date: on(-5), time: "13:05", customerId: null, payment: "easypaisa", soldBy: "Asif", lines: [line("m-amoxil", "AX1192", 20, 290), line("m-flagyl", "FL6610", 10, 30.5)] }
];

interface Move { date: IsoDate; kind: LedgerEntry["kind"]; description: string; debit: Paisa; credit: Paisa }

function ledger(prefix: string, moves: Move[]): LedgerEntry[] {
  const sorted = [...moves].sort((a, b) => a.date.localeCompare(b.date));
  const balances = runningBalances(sorted);
  return sorted.map((m, i) => ({ id: `${prefix}-${i}`, ...m, balance: balances[i] }));
}

const bill = (days: number, ref: string, amount: number): Move => ({ date: on(days), kind: "bill", description: ref, debit: rupees(amount), credit: 0 });
const paid = (days: number, ref: string, amount: number): Move => ({ date: on(days), kind: "payment", description: ref, debit: 0, credit: rupees(amount) });
const opening = (amount: number): Move => ({ date: on(-60), kind: "opening", description: "Opening balance", debit: rupees(amount), credit: 0 });

export const SUPPLIER_LEDGERS: Record<string, LedgerEntry[]> = {
  "s-premier": ledger("lp", [opening(100_050), bill(-27, "Purchase GRN-2150 · PD-87611", 55_900), paid(-19, "Payment · cheque 044812", 60_000), bill(-13, "Purchase GRN-2198 · PD-87940", 72_500), paid(-5, "Payment · cash", 50_000), bill(0, "Purchase GRN-2241 · PD-88213", 29_850)]),
  "s-muller": ledger("lm", [opening(42_200), bill(-9, "Purchase GRN-2207 · MP-5531", 54_000)]),
  "s-ibrahim": ledger("li", [opening(22_500), bill(-16, "Purchase GRN-2181 · IP-1190", 38_500)]),
  "s-city": ledger("lc", [opening(30_100), bill(-6, "Purchase GRN-2222 · CM-778", 20_000), paid(-2, "Payment · cash", 6_000)]),
  "s-getz": ledger("lg", [bill(-20, "Purchase GRN-2170 · advance", 18_400), paid(-20, "Advance paid · bank", 18_400)])
};

export const CUSTOMER_LEDGERS: Record<string, LedgerEntry[]> = {
  "c-naseer": ledger("cn", [bill(-46, "Bill B-9811", 3_200), bill(-30, "Bill B-10022", 4_100), paid(-20, "Cash received", 2_000), bill(0, "Bill B-10408", 4_550)]),
  "c-farah": ledger("cf", [bill(-34, "Bill B-9950", 5_440), bill(-3, "Bill B-10377", 760)]),
  "c-zahid": ledger("cz", [bill(-12, "Bill B-10199", 4_400)]),
  "c-saima": ledger("cs", [bill(-5, "Bill B-10360", 2_150)])
};

/** Base units of each medicine sold over the last 30 days (for reorder and reports). */
export const SOLD_30_DAYS: Record<string, number> = {
  "m-augmentin": 420, "m-amclav": 180, "m-amoxil": 520, "m-panadol": 2_400, "m-calpol": 64, "m-risek": 180, "m-brufen": 600,
  "m-glucophage": 900, "m-nexum": 112, "m-ors": 140, "m-ventolin": 9, "m-xanax": 60, "m-flagyl": 380, "m-softin": 70
};

export const RX_REGISTER: RxEntry[] = [
  { id: "rx-1", date: TODAY, billNo: "B-10412", patient: "Walk-in", doctor: "Dr. Saleem (Mayo)", slipRef: "0412", medicineId: "m-augmentin", batchNo: "AG2391", quantity: 12, isControlled: false },
  { id: "rx-2", date: on(-1), billNo: "B-10399", patient: "Kamran Ali", doctor: "Dr. Nadia Rauf", slipRef: "NR-88", medicineId: "m-xanax", batchNo: "XN0915", quantity: 10, isControlled: true },
  { id: "rx-3", date: on(-2), billNo: "B-10391", patient: "Walk-in", doctor: "Dr. Saleem (Mayo)", slipRef: "0398", medicineId: "m-augmentin", batchNo: "AG2455", quantity: 6, isControlled: false },
  { id: "rx-4", date: on(-4), billNo: "B-10366", patient: "Rubina Bibi", doctor: "Dr. Nadia Rauf", slipRef: "NR-71", medicineId: "m-xanax", batchNo: "XN0915", quantity: 20, isControlled: true },
  { id: "rx-5", date: on(-5), billNo: "B-10360", patient: "Walk-in", doctor: "Dr. Imtiaz", slipRef: "—", medicineId: "m-amoxil", batchNo: "AX1192", quantity: 20, isControlled: false }
];

export const STAFF: StaffMember[] = [
  { id: "u-asif", name: "Asif Khan", role: "OWNER", isActive: true, lastSeen: "now" },
  { id: "u-ahmed", name: "Ahmed", role: "SALESMAN", isActive: true, lastSeen: "today 11:42" },
  { id: "u-bilal", name: "Bilal", role: "SALESMAN", isActive: true, lastSeen: "yesterday 23:10" },
  { id: "u-sana", name: "Sana (manager)", role: "MANAGER", isActive: false, lastSeen: "2 weeks ago" }
];

export const SETTINGS: StoreSettings = {
  storeName: "Al-Shifa Medical Store", address: "Shop 12, Main Boulevard, Lahore", phone: "042-0000000",
  drugLicenceNo: "DSL-LHR-04512", licenceExpiry: on(74), ntn: "0000000-0",
  receiptFooter: "Medicines once sold are returnable within 7 days with the bill. Shukriya!",
  printUrduOnReceipt: true, receiptPrinter: "Black Copper BC-85AC (USB)", labelPrinter: "None", paperWidth: "80mm",
  expiryWarnDays: 90, allowLooseTablets: true, maxDiscountPercent: 10, backupFolder: "D:\\CellarisBackup", backupDaily: true
};
