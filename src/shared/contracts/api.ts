import type { Batch, StockMovement } from "./batch";
import type { DailySales, DashboardSummary } from "./dashboard";
import type { Medicine, MedicineDraft } from "./medicine";
import type { Customer, Supplier } from "./party";
import type { SaleDraft, SaleReceipt } from "./sale";
import type { Bill, CustomerReturn, ReturnResult, SupplierReturn } from "./bill";
import type { LedgerEntry, PaymentInput, RateRow } from "./ledger";
import type { ReorderRow, RxEntry } from "./records";
import type { ReportRange, ReportSummary } from "./report";
import type { StaffMember, StoreSettings } from "./settings";
import type { StockAdjustment } from "./stock-count";

/**
 * Everything the renderer may ask of the main process. Channel names follow `domain:action-kebab`.
 * In this frontend phase the renderer uses an in-memory implementation (`services/mock`); the
 * Electron build will expose the same interface from preload via `window.pharmacy`.
 */
export interface PharmacyApi {
  "auth:login"(input: { username: string; pin: string }): Promise<{ displayName: string; role: StaffRole }>;
  "dashboard:summary"(): Promise<DashboardSummary>;
  "dashboard:sales-trend"(input: { days: number }): Promise<DailySales[]>;
  "medicines:list"(input: { query: string }): Promise<Medicine[]>;
  "medicines:save"(input: { id: string | null; draft: MedicineDraft }): Promise<Medicine>;
  "batches:list"(input: { medicineId?: string }): Promise<Batch[]>;
  "batches:movements"(input: { batchId: string }): Promise<StockMovement[]>;
  "suppliers:list"(): Promise<Supplier[]>;
  "customers:list"(): Promise<Customer[]>;
  "sales:checkout"(input: SaleDraft): Promise<SaleReceipt>;
  "sales:find-bill"(input: { billNo: string }): Promise<Bill | null>;
  "sales:recent-bills"(input: { limit: number }): Promise<Bill[]>;
  "returns:customer"(input: CustomerReturn): Promise<ReturnResult>;
  "returns:supplier"(input: SupplierReturn): Promise<ReturnResult>;
  "stock:adjust"(input: StockAdjustment): Promise<{ adjusted: number }>;
  "suppliers:ledger"(input: { supplierId: string }): Promise<LedgerEntry[]>;
  "suppliers:rates"(input: { supplierId: string }): Promise<RateRow[]>;
  "suppliers:pay"(input: PaymentInput): Promise<LedgerEntry>;
  "customers:ledger"(input: { customerId: string }): Promise<LedgerEntry[]>;
  "customers:receive"(input: PaymentInput): Promise<LedgerEntry>;
  "reports:summary"(input: { range: ReportRange }): Promise<ReportSummary>;
  "records:rx-register"(input: { onlyControlled: boolean }): Promise<RxEntry[]>;
  "reorder:suggestions"(): Promise<ReorderRow[]>;
  "settings:get"(): Promise<StoreSettings>;
  "settings:save"(input: StoreSettings): Promise<StoreSettings>;
  "staff:list"(): Promise<StaffMember[]>;
}

export type StaffRole = "OWNER" | "MANAGER" | "SALESMAN";
export type ApiChannel = keyof PharmacyApi;
