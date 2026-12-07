import { useEffect } from "react";
import { NAV_ENTRIES } from "./nav-config";
import { useApp } from "./app-store";

/** F-key shortcuts from the nav config (F2 → Billing). Ctrl+K focuses the top search. */
export function useGlobalHotkeys(): void {
  const go = useApp((s) => s.go);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const entry = NAV_ENTRIES.find((n) => n.shortcut === e.key);
      if (entry) { e.preventDefault(); go(entry.key); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>("#global-search")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);
}
