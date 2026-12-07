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

const LATENCY_MS = 120;
const OVERDUE_DAYS = 30;
const DUE_WINDOW_DAYS = 7;
const wait = <T,>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS));

const medicines = [...MEDICINES];
const batches = [...BATCHES];
let billSeq = 10_412;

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
    return wait(SUPPLIERS);
  },
  async "customers:list"() {
    return wait(CUSTOMERS);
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
