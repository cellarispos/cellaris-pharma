import React from "react";
import { BillingScreen } from "../../modules/billing/BillingScreen";
import { DashboardScreen } from "../../modules/dashboard/DashboardScreen";
import { ExpiryScreen } from "../../modules/expiry/ExpiryScreen";
import { MedicinesScreen } from "../../modules/medicines/MedicinesScreen";
import { PlannedScreen } from "../../modules/planned/PlannedScreen";
import { ReceiveStockScreen } from "../../modules/receiving/ReceiveStockScreen";
import { BatchStockScreen } from "../../modules/stock/BatchStockScreen";
import type { ScreenKey } from "./nav-config";

const BUILT: Partial<Record<ScreenKey, React.FC>> = {
  dashboard: DashboardScreen,
  billing: BillingScreen,
  medicines: MedicinesScreen,
  stock: BatchStockScreen,
  receive: ReceiveStockScreen,
  expiry: ExpiryScreen
};

export const ModuleRouter: React.FC<{ readonly screen: ScreenKey; readonly focusId: string | null }> = ({ screen, focusId }) => {
  const Screen = BUILT[screen];
  // Keyed by screen + focus so opening the same screen with new context starts fresh.
  return Screen ? <Screen key={`${screen}:${focusId ?? ""}`} /> : <PlannedScreen screen={screen} />;
};
