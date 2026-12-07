import type { Batch, StockMovement } from "./batch";
import type { DailySales, DashboardSummary } from "./dashboard";
import type { Medicine, MedicineDraft } from "./medicine";
import type { Customer, Supplier } from "./party";
import type { SaleDraft, SaleReceipt } from "./sale";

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
}

export type StaffRole = "OWNER" | "MANAGER" | "SALESMAN";
export type ApiChannel = keyof PharmacyApi;
