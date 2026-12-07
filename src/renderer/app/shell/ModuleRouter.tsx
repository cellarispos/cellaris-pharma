import React from "react";
import { AdjustScreen } from "../../modules/adjust/AdjustScreen";
import { BillingScreen } from "../../modules/billing/BillingScreen";
import { CustomersScreen } from "../../modules/customers/CustomersScreen";
import { DashboardScreen } from "../../modules/dashboard/DashboardScreen";
import { ExpiryScreen } from "../../modules/expiry/ExpiryScreen";
import { ImportScreen } from "../../modules/import/ImportScreen";
import { MedicinesScreen } from "../../modules/medicines/MedicinesScreen";
import { ReceiveStockScreen } from "../../modules/receiving/ReceiveStockScreen";
import { RecordsScreen } from "../../modules/records/RecordsScreen";
import { ReorderScreen } from "../../modules/reorder/ReorderScreen";
import { ReportsScreen } from "../../modules/reports/ReportsScreen";
import { ReturnsScreen } from "../../modules/returns/ReturnsScreen";
import { SettingsScreen } from "../../modules/settings/SettingsScreen";
import { BatchStockScreen } from "../../modules/stock/BatchStockScreen";
import { SuppliersScreen } from "../../modules/suppliers/SuppliersScreen";
import type { ScreenKey } from "./nav-config";

const SCREENS: Record<ScreenKey, React.FC> = {
  dashboard: DashboardScreen,
  billing: BillingScreen,
  returns: ReturnsScreen,
  medicines: MedicinesScreen,
  stock: BatchStockScreen,
  receive: ReceiveStockScreen,
  expiry: ExpiryScreen,
  adjust: AdjustScreen,
  reorder: ReorderScreen,
  suppliers: SuppliersScreen,
  customers: CustomersScreen,
  reports: ReportsScreen,
  records: RecordsScreen,
  import: ImportScreen,
  settings: SettingsScreen
};

export const ModuleRouter: React.FC<{ readonly screen: ScreenKey; readonly focusId: string | null }> = ({ screen, focusId }) => {
  const Screen = SCREENS[screen];
  // Keyed by screen + focus so opening the same screen with new context starts fresh.
  return <Screen key={`${screen}:${focusId ?? ""}`} />;
};
