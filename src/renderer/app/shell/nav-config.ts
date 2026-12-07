import type { IconName } from "../../components/ui/Icon";

export type ScreenKey =
  | "dashboard" | "billing" | "returns"
  | "medicines" | "stock" | "receive" | "expiry" | "adjust" | "reorder"
  | "suppliers" | "customers" | "reports"
  | "records" | "import" | "settings";

export type Phase = "MVP" | "V2" | "V3";

export interface NavEntry {
  readonly key: ScreenKey;
  readonly label: string;
  readonly urdu: string;
  readonly icon: IconName;
  readonly phase: Phase;
  readonly shortcut?: string;
}

export interface NavGroup {
  readonly title: string | null;
  readonly items: readonly NavEntry[];
}

/** Sidebar order and labels. Phase tags show only for screens after the MVP. */
export const NAV_GROUPS: readonly NavGroup[] = [
  { title: null, items: [
    { key: "dashboard", label: "Dashboard", urdu: "ڈیش بورڈ", icon: "dashboard", phase: "MVP" },
    { key: "billing", label: "Billing", urdu: "بلنگ", icon: "billing", phase: "MVP", shortcut: "F2" },
    { key: "returns", label: "Returns", urdu: "واپسی", icon: "returns", phase: "MVP" }
  ] },
  { title: "Stock", items: [
    { key: "medicines", label: "Medicines", urdu: "ادویات", icon: "medicines", phase: "MVP" },
    { key: "stock", label: "Batch stock", urdu: "اسٹاک", icon: "stock", phase: "MVP" },
    { key: "receive", label: "Receive stock", urdu: "وصولی", icon: "receive", phase: "MVP" },
    { key: "expiry", label: "Expiry", urdu: "میعاد", icon: "expiry", phase: "MVP" },
    { key: "adjust", label: "Count & adjust", urdu: "گنتی", icon: "adjust", phase: "MVP" },
    { key: "reorder", label: "Reorder", urdu: "آرڈر", icon: "reorder", phase: "V3" }
  ] },
  { title: "Money", items: [
    { key: "suppliers", label: "Suppliers", urdu: "سپلائر", icon: "suppliers", phase: "MVP" },
    { key: "customers", label: "Customers", urdu: "ادھار", icon: "customers", phase: "MVP" },
    { key: "reports", label: "Reports", urdu: "رپورٹ", icon: "reports", phase: "MVP" }
  ] },
  { title: "Admin", items: [
    { key: "records", label: "Rx records", urdu: "ریکارڈ", icon: "records", phase: "V2" },
    { key: "import", label: "Data import", urdu: "ڈیٹا", icon: "import", phase: "MVP" },
    { key: "settings", label: "Settings", urdu: "ترتیبات", icon: "settings", phase: "MVP" }
  ] }
];

export const NAV_ENTRIES: readonly NavEntry[] = NAV_GROUPS.flatMap((g) => g.items);

export function navEntry(key: ScreenKey): NavEntry {
  const found = NAV_ENTRIES.find((e) => e.key === key);
  if (!found) throw new Error(`Unknown screen ${key}`);
  return found;
}
