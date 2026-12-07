import React, { useMemo, useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { formatMonthYear } from "@shared/core/time";
import type { Batch } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import { expiryBucket, type ExpiryBucket } from "@shared/pharmacy/expiry";
import { describeQuantity, priceForBaseUnits } from "@shared/pharmacy/units";
import { useApp } from "../../app/shell/app-store";
import { ExpiryBadge } from "../../components/pharmacy/ExpiryBadge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { KpiCard } from "../../components/ui/KpiCard";
import { PageHeader } from "../../components/ui/PageHeader";
import { Tabs } from "../../components/ui/Segmented";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

type ExpiryWindow = "expired" | "within30" | "within90" | "within180";
const WINDOWS: ReadonlyArray<{ value: ExpiryWindow; label: string }> = [
  { value: "within30", label: "0–30 days" }, { value: "within90", label: "31–90 days" }, { value: "within180", label: "3–6 months" }, { value: "expired", label: "Expired" }
];
const ACTION: Record<ExpiryWindow, string> = { expired: "Move to return note", within30: "Return to distributor", within90: "Sell first / discount", within180: "Watch" };

async function load() {
  const [batches, medicines, suppliers] = await Promise.all([call("batches:list", {}), call("medicines:list", { query: "" }), call("suppliers:list")]);
  return { batches, medicines, suppliers };
}

export const ExpiryScreen: React.FC = () => {
  const go = useApp((s) => s.go);
  const showToast = useToast((s) => s.show);
  const { data, error, isLoading, reload } = useApi(load);
  const [tab, setTab] = useState<ExpiryWindow>("within30");
  const byId = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);

  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (isLoading || !data) return <div className="screen"><PageHeader title="Expiry" /><SkeletonRows rows={6} /></div>;

  const value = (b: Batch) => { const m = byId.get(b.medicineId); return m ? priceForBaseUnits(m.ladder, b.costPerPack, b.quantity) : 0; };
  const inWindow = (w: ExpiryBucket) => data.batches.filter((b) => b.quantity > 0 && expiryBucket(b.expiry, TODAY) === w);
  const totals = WINDOWS.map((w) => ({ ...w, batches: inWindow(w.value), amount: sumPaisa(inWindow(w.value).map(value)) }));
  const rows = inWindow(tab).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const supplierName = (id: string) => data.suppliers.find((s) => s.id === id)?.name ?? "—";

  return (
    <div className="screen">
      <PageHeader title="Expiry" summary="Return it before it expires: most distributors take stock back 3–6 months before expiry." actions={<Button variant="primary" onClick={() => go("returns")}>Make return note</Button>} />
      <div className="grid grid-kpi">
        {totals.map((t) => <KpiCard key={t.value} icon={t.value === "expired" ? "alert" : "expiry"} value={formatMoney(t.amount)} label={t.label} foot={`${t.batches.length} batches at cost`} onOpen={() => setTab(t.value)} />)}
      </div>
      <Card isFlush>
        <div style={{ padding: "6px 18px 0" }}><Tabs label="Expiry window" value={tab} onChange={setTab} options={WINDOWS} /></div>
        {rows.length === 0 ? <EmptyState title="Nothing in this window" hint="Good. Check the next tab." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Left</th><th className="right">Qty</th><th className="right">Cost value</th><th>Distributor</th><th>Suggested</th></tr></thead>
              <tbody>
                {rows.map((b) => {
                  const m = byId.get(b.medicineId);
                  if (!m) return null;
                  return (
                    <tr key={b.id}>
                      <td className="strong">{m.brand} {m.strength}</td>
                      <td>{b.batchNo}</td>
                      <td className="num">{formatMonthYear(b.expiry)}</td>
                      <td><ExpiryBadge expiry={b.expiry} today={TODAY} /></td>
                      <td className="right num">{describeQuantity(m.ladder, b.quantity)}</td>
                      <td className="right num strong">{formatMoney(value(b))}</td>
                      <td className="muted">{supplierName(b.supplierId)}</td>
                      <td><Button size="sm" onClick={() => showToast(`${m.brand} ${b.batchNo}: ${ACTION[tab].toLowerCase()}`)}>{ACTION[tab]}</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
