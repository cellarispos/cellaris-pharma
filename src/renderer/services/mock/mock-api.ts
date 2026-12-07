import { sumPaisa } from "@shared/core/money";
import { daysBetween, formatDayMonth } from "@shared/core/time";
import type { PharmacyApi } from "@shared/contracts/api";
import type { StockMovement } from "@shared/contracts/batch";
import { MedicineDraftSchema, type Medicine } from "@shared/contracts/medicine";
import { SaleDraftSchema } from "@shared/contracts/sale";
import { expiryBucket } from "@shared/pharmacy/expiry";
import { allocateFefo } from "@shared/pharmacy/fefo";
import { searchMedicines } from "@shared/pharmacy/medicine-search";
import { priceForBaseUnits } from "@shared/pharmacy/units";
import { percentOf } from "@shared/core/money";
import { BATCHES, CUSTOMERS, MEDICINES, SALES_TREND, SUPPLIERS, TODAY } from "./seed";
import { BILLS, CUSTOMER_LEDGERS, RX_REGISTER, SETTINGS, SOLD_30_DAYS, STAFF, SUPPLIER_LEDGERS } from "./seed-records";
import { CustomerReturnSchema, SupplierReturnSchema } from "@shared/contracts/bill";
import { PaymentInputSchema, type LedgerEntry, type PaymentInput } from "@shared/contracts/ledger";
import type { ReportRange } from "@shared/contracts/report";
import { StoreSettingsSchema } from "@shared/contracts/settings";
import { StockAdjustmentSchema } from "@shared/contracts/stock-count";
import { reorderAdvice } from "@shared/pharmacy/reorder";
import { mulDiv } from "@shared/core/money";

const LATENCY_MS = 120;
const OVERDUE_DAYS = 30;
const DUE_WINDOW_DAYS = 7;
const wait = <T,>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS));

const medicines = [...MEDICINES];
const batches = [...BATCHES];
const bills = structuredClone(BILLS);
const supplierLedgers = structuredClone(SUPPLIER_LEDGERS);
const customerLedgers = structuredClone(CUSTOMER_LEDGERS);
let settings = structuredClone(SETTINGS);
let billSeq = 10_412;
let noteSeq = 31;
const REORDER_TARGET_DAYS = 14;
const REORDER_LEAD_DAYS = 2;
const SALES_DAYS = 30;
const RANGE_DAYS: Record<ReportRange, number> = { today: 1, "7d": 7, "30d": 30, month: 7 };
const PROFIT_PERCENT = 16;

function balanceOf(entries: readonly LedgerEntry[] | undefined): number {
  return entries && entries.length ? entries[entries.length - 1].balance : 0;
}

function postPayment(book: Record<string, LedgerEntry[]>, input: PaymentInput, label: string): LedgerEntry {
  const valid = PaymentInputSchema.parse(input);
  const entries = book[valid.partyId] ?? (book[valid.partyId] = []);
  const balance = balanceOf(entries);
  if (valid.amount > balance) throw new Error("That is more than the balance.");
  const entry: LedgerEntry = { id: `pay-${Date.now()}`, date: TODAY, kind: "payment", description: `${label} · ${valid.method}${valid.note ? ` · ${valid.note}` : ""}`, debit: 0, credit: valid.amount, balance: balance - valid.amount };
  entries.push(entry);
  return entry;
}

function batchValue(batchId: string, quantity: number, field: "mrpPerPack" | "costPerPack"): number {
  const b = batches.find((x) => x.id === batchId);
  if (!b) throw new Error("Batch not found.");
  return priceForBaseUnits(medicineById(b.medicineId).ladder, b[field], quantity);
}

function medicineById(id: string): Medicine {
  const found = medicines.find((m) => m.id === id);
  if (!found) throw new Error("This medicine is no longer in the list.");
  return found;
}

function expiringWithin90() {
  return batches.filter((b) => b.status === "sellable" && ["within30", "within90"].includes(expiryBucket(b.expiry, TODAY)));
}

function movementsFor(batchId: string): StockMovement[] {
  const b = batches.find((x) => x.id === batchId);
  if (!b) return [];
  return [
    { id: `${batchId}-1`, batchId, kind: "received", delta: b.quantity + 15, at: `${formatDayMonth(b.receivedOn)} · 11:20`, by: "Owner", note: "Distributor bill" },
    { id: `${batchId}-2`, batchId, kind: "sold", delta: -12, at: "this month", by: "Ahmed", note: "6 bills" },
    { id: `${batchId}-3`, batchId, kind: "customer-return", delta: 2, at: "last week", by: "Ahmed", note: "Unopened, bill checked" },
    { id: `${batchId}-4`, batchId, kind: "adjustment", delta: -5, at: "yesterday", by: "Owner", note: "Damaged pack" }
  ];
}

export const mockApi: PharmacyApi = {
  async "auth:login"({ username, pin }) {
    if (pin.length < 4) throw new Error("PIN must be at least 4 digits.");
    return wait({ displayName: username.trim() || "Asif Khan", role: "OWNER" });
  },
  async "dashboard:summary"() {
    const today = SALES_TREND[SALES_TREND.length - 1];
    const lastWeek = SALES_TREND[SALES_TREND.length - 8];
    const expiring = expiringWithin90();
    const dueSoon = SUPPLIERS.filter((s) => s.nextDue && daysBetween(TODAY, s.nextDue.on) <= DUE_WINDOW_DAYS);
    return wait({
      today: TODAY, salesToday: today.total, billsToday: today.bills, salesSameDayLastWeek: lastWeek.total,
      expiring90Value: sumPaisa(expiring.map((b) => priceForBaseUnits(medicineById(b.medicineId).ladder, b.mrpPerPack, b.quantity))),
      expiring90Batches: expiring.length,
      supplierDue7Days: sumPaisa(dueSoon.map((s) => s.nextDue?.amount ?? 0)), supplierDueCount: dueSoon.length,
      customerCredit: sumPaisa(CUSTOMERS.map((c) => c.balance)),
      customersOver30Days: CUSTOMERS.filter((c) => c.oldestDueOn && daysBetween(c.oldestDueOn, TODAY) > OVERDUE_DAYS).length,
      customersWithCredit: CUSTOMERS.filter((c) => c.balance > 0).length
    });
  },
  async "dashboard:sales-trend"({ days }) {
    return wait(SALES_TREND.slice(-days));
  },
  async "medicines:list"({ query }) {
    const active = medicines.filter((m) => m.isActive);
    return wait(query.trim() ? searchMedicines(active, query, 50) : [...active].sort((a, b) => a.brand.localeCompare(b.brand)));
  },
  async "medicines:save"({ id, draft }) {
    const valid = MedicineDraftSchema.parse(draft);
    if (id) {
      const index = medicines.findIndex((m) => m.id === id);
      medicines[index] = { ...valid, id };
      return wait(medicines[index]);
    }
    const created: Medicine = { ...valid, id: `m-${Date.now()}` };
    medicines.push(created);
    return wait(created);
  },
  async "batches:list"({ medicineId }) {
    return wait(medicineId ? batches.filter((b) => b.medicineId === medicineId) : batches);
  },
  async "batches:movements"({ batchId }) {
    return wait(movementsFor(batchId));
  },
  async "suppliers:list"() {
    return wait(SUPPLIERS.map((x) => ({ ...x, balance: balanceOf(supplierLedgers[x.id]) })));
  },
  async "customers:list"() {
    return wait(CUSTOMERS.map((c) => ({ ...c, balance: balanceOf(customerLedgers[c.id]) })));
  },
  async "sales:find-bill"({ billNo }) {
    const q = billNo.trim().toUpperCase().replace(/^B-?/, "");
    return wait(bills.find((b) => b.billNo.endsWith(q) && q.length >= 3) ?? null);
  },
  async "sales:recent-bills"({ limit }) {
    return wait(bills.slice(0, limit));
  },
  async "returns:customer"(input) {
    const valid = CustomerReturnSchema.parse(input);
    const bill = bills.find((b) => b.id === valid.billId);
    if (!bill) throw new Error("Bill not found.");
    let amount = 0;
    for (const r of valid.lines) {
      const sold = bill.lines.find((l) => l.batchId === r.batchId);
      if (!sold || r.quantity > sold.quantity - sold.returned) throw new Error("You cannot return more than was sold on this bill.");
      sold.returned += r.quantity;
      amount += mulDiv(sold.net, r.quantity, sold.quantity);
      const b = batches.find((x) => x.id === r.batchId);
      if (b) b.quantity += r.quantity;
    }
    if (valid.refundAs === "reduce-baki") {
      if (!bill.customerId) throw new Error("This bill has no customer account.");
      const entries = customerLedgers[bill.customerId] ?? [];
      entries.push({ id: `ret-${Date.now()}`, date: TODAY, kind: "return", description: `Return on ${bill.billNo}`, debit: 0, credit: amount, balance: balanceOf(entries) - amount });
    }
    noteSeq += 1;
    return wait({ noteNo: `CR-${noteSeq}`, amount });
  },
  async "returns:supplier"(input) {
    const valid = SupplierReturnSchema.parse(input);
    let amount = 0;
    for (const r of valid.lines) {
      const b = batches.find((x) => x.id === r.batchId);
      if (!b || r.quantity > b.quantity) throw new Error("Return quantity is more than the stock in that batch.");
      amount += batchValue(b.id, r.quantity, "costPerPack");
      b.quantity -= r.quantity;
    }
    noteSeq += 1;
    const entries = supplierLedgers[valid.supplierId] ?? (supplierLedgers[valid.supplierId] = []);
    entries.push({ id: `rn-${noteSeq}`, date: TODAY, kind: "return", description: `Return note RN-${noteSeq} · ${valid.reason}`, debit: 0, credit: amount, balance: balanceOf(entries) - amount });
    return wait({ noteNo: `RN-${noteSeq}`, amount });
  },
  async "stock:adjust"(input) {
    const valid = StockAdjustmentSchema.parse(input);
    let adjusted = 0;
    for (const l of valid.lines) {
      const b = batches.find((x) => x.id === l.batchId);
      if (b && b.quantity !== l.counted) { b.quantity = l.counted; adjusted += 1; }
    }
    return wait({ adjusted });
  },
  async "suppliers:ledger"({ supplierId }) {
    return wait(supplierLedgers[supplierId] ?? []);
  },
  async "suppliers:rates"({ supplierId }) {
    const mine = batches.filter((b) => b.supplierId === supplierId);
    const seen = new Set<string>();
    const rows = mine.filter((b) => !seen.has(b.medicineId) && seen.add(b.medicineId)).map((b) => {
      const others = batches.filter((o) => o.medicineId === b.medicineId && o.supplierId !== supplierId).sort((x, y) => x.costPerPack - y.costPerPack);
      const best = others[0];
      return { medicineId: b.medicineId, thisSupplier: b.costPerPack, bestOther: best ? best.costPerPack : null, bestOtherSupplierId: best ? best.supplierId : null, lastChangePercent: b.medicineId === "m-risek" ? 4 : 0 };
    });
    return wait(rows);
  },
  async "suppliers:pay"(input) {
    return wait(postPayment(supplierLedgers, input, "Payment"));
  },
  async "customers:ledger"({ customerId }) {
    return wait(customerLedgers[customerId] ?? []);
  },
  async "customers:receive"(input) {
    return wait(postPayment(customerLedgers, input, "Received"));
  },
  async "reports:summary"({ range }) {
    const days = SALES_TREND.slice(-RANGE_DAYS[range]);
    const sales = sumPaisa(days.map((d) => d.total));
    const bills = days.reduce((n, d) => n + d.bills, 0);
    const share = (pct: number) => mulDiv(sales, pct, 100);
    const soldTotal = Object.values(SOLD_30_DAYS).reduce((a, b) => a + b, 0);
    const top = medicines.map((m) => {
      const units = Math.round(((SOLD_30_DAYS[m.id] ?? 0) * RANGE_DAYS[range]) / SALES_DAYS);
      const value = priceForBaseUnits(m.ladder, m.mrpPerPack, units);
      const rupees = Math.round(value / 100) * 100;
      return { medicineId: m.id, units, sales: rupees, profit: Math.round(percentOf(rupees, PROFIT_PERCENT) / 100) * 100 };
    }).sort((a, b) => b.sales - a.sales).slice(0, 8);
    const companies = new Map<string, number>();
    for (const m of medicines) companies.set(m.company, (companies.get(m.company) ?? 0) + ((SOLD_30_DAYS[m.id] ?? 0) / soldTotal));
    return wait({
      sales, bills, profit: percentOf(sales, PROFIT_PERCENT), returns: share(1.2),
      byPayment: [{ method: "Cash", amount: share(71) }, { method: "Easypaisa / JazzCash", amount: share(14) }, { method: "Card", amount: share(6) }, { method: "Baki", amount: sales - share(71) - share(14) - share(6) }],
      byStaff: [{ name: "Ahmed", sales: share(58), bills: Math.round(bills * 0.58) }, { name: "Bilal", sales: share(30), bills: Math.round(bills * 0.3) }, { name: "Asif Khan", sales: sales - share(58) - share(30), bills: bills - Math.round(bills * 0.58) - Math.round(bills * 0.3) }],
      topMedicines: top,
      byCompany: [...companies.entries()].map(([company, f]) => { const v = Math.round((sales * f) / 100) * 100; return { company, sales: v, profit: Math.round(percentOf(v, PROFIT_PERCENT) / 100) * 100 }; }).sort((a, b) => b.sales - a.sales)
    });
  },
  async "records:rx-register"({ onlyControlled }) {
    return wait(onlyControlled ? RX_REGISTER.filter((r) => r.isControlled) : RX_REGISTER);
  },
  async "reorder:suggestions"() {
    const rows = medicines.map((m) => {
      const own = batches.filter((b) => b.medicineId === m.id && b.status === "sellable");
      const inStock = own.reduce((n, b) => n + b.quantity, 0);
      const advice = reorderAdvice({ ladder: m.ladder, inStock, soldUnits: SOLD_30_DAYS[m.id] ?? 0, salesDays: SALES_DAYS, targetDays: REORDER_TARGET_DAYS, leadDays: REORDER_LEAD_DAYS });
      const cheapest = [...own].sort((a, b) => a.costPerPack - b.costPerPack)[0] ?? batches.find((b) => b.medicineId === m.id);
      return { medicineId: m.id, inStock, soldPerDay: advice.soldPerDay, daysOfCover: Number.isFinite(advice.daysOfCover) ? Math.round(advice.daysOfCover) : 999, suggestPacks: advice.suggestPacks, supplierId: cheapest?.supplierId ?? "s-premier", costPerPack: cheapest?.costPerPack ?? 0 };
    });
    return wait(rows.filter((r) => r.suggestPacks > 0).sort((a, b) => a.daysOfCover - b.daysOfCover));
  },
  async "settings:get"() {
    return wait(settings);
  },
  async "settings:save"(input) {
    settings = StoreSettingsSchema.parse(input);
    return wait(settings);
  },
  async "staff:list"() {
    return wait(STAFF);
  },
  async "sales:checkout"(input) {
    const draft = SaleDraftSchema.parse(input);
    let total = 0;
    for (const line of draft.lines) {
      const medicine = medicineById(line.medicineId);
      const stock = batches.filter((b) => b.medicineId === line.medicineId).map((b) => ({ ...b, isSellable: b.status === "sellable" }));
      const allocation = allocateFefo(stock, line.quantity, TODAY);
      if (allocation.shortBy > 0) throw new Error(`Not enough ${medicine.brand} in stock.`);
      for (const part of allocation.lines) {
        const target = batches.find((b) => b.id === part.batchId);
        if (target) target.quantity -= part.quantity;
      }
      const gross = priceForBaseUnits(medicine.ladder, medicine.mrpPerPack, line.quantity);
      total += gross - percentOf(gross, line.discountPercent);
    }
    if (draft.payment !== "credit" && draft.tendered < total) throw new Error("Cash received is less than the bill.");
    billSeq += 1;
    return wait({ id: `sale-${billSeq}`, billNo: `B-${billSeq}`, total, change: draft.payment === "credit" ? 0 : draft.tendered - total, at: new Date().toISOString() });
  }
};
