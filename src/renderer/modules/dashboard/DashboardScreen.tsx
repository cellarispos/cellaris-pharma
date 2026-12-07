import React from "react";
import { formatMoney } from "@shared/core/money";
import { daysBetween, formatMonthYear, formatWeekdayDayMonth } from "@shared/core/time";
import type { Batch } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import { expiryBucket } from "@shared/pharmacy/expiry";
import { describeQuantity, priceForBaseUnits } from "@shared/pharmacy/units";
import { useApp } from "../../app/shell/app-store";
import { ExpiryBadge } from "../../components/pharmacy/ExpiryBadge";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { KpiCard } from "../../components/ui/KpiCard";
import { PageHeader } from "../../components/ui/PageHeader";
import { ErrorState, SkeletonRows } from "../../components/ui/States";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";
import { SalesTrendChart } from "./SalesTrendChart";

const TREND_DAYS = 14;
const PERCENT = 100;
const EXPIRING_ROWS = 5;
const LOW_STOCK_ROWS = 4;

async function loadDashboard() {
  const [summary, trend, batches, medicines, suppliers] = await Promise.all([
    call("dashboard:summary"), call("dashboard:sales-trend", { days: TREND_DAYS }), call("batches:list", {}), call("medicines:list", { query: "" }), call("suppliers:list")
  ]);
  return { summary, trend, batches, medicines, suppliers };
}

function stockByMedicine(batches: readonly Batch[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const b of batches) if (b.status === "sellable") totals.set(b.medicineId, (totals.get(b.medicineId) ?? 0) + b.quantity);
  return totals;
}

function firstName(name: string): string {
  return name.split(" ")[0];
}

export const DashboardScreen: React.FC = () => {
  const go = useApp((s) => s.go);
  const session = useApp((s) => s.session);
  const { data, error, isLoading, reload } = useApi(loadDashboard);

  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (isLoading || !data) return <div className="screen"><PageHeader title="Store Dashboard" /><SkeletonRows rows={8} /></div>;

  const { summary: s, trend, batches, medicines, suppliers } = data;
  const byId = new Map<string, Medicine>(medicines.map((m) => [m.id, m]));
  const change = Math.round(((s.salesToday - s.salesSameDayLastWeek) / s.salesSameDayLastWeek) * PERCENT);
  const expiring = batches
    .filter((b) => b.status === "sellable" && ["within30", "within90"].includes(expiryBucket(b.expiry, s.today)))
    .sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, EXPIRING_ROWS);
  const stock = stockByMedicine(batches);
  const lowStock = medicines.filter((m) => (stock.get(m.id) ?? 0) < m.reorderLevel)
    .sort((a, b) => (stock.get(a.id) ?? 0) / a.reorderLevel - (stock.get(b.id) ?? 0) / b.reorderLevel).slice(0, LOW_STOCK_ROWS);
  const dues = suppliers.filter((x) => x.nextDue).sort((a, b) => (a.nextDue?.on ?? "").localeCompare(b.nextDue?.on ?? ""));

  return (
    <div className="screen">
      <PageHeader
        eyebrow={`Welcome back, ${firstName(session?.displayName ?? "")}`}
        title="Store Dashboard"
        summary="Sell first what expires first."
        actions={<>
          <Button icon="calendar">Today · {formatWeekdayDayMonth(s.today)}</Button>
          <Button variant="primary" shortcut="F2" onClick={() => go("billing")}>New bill</Button>
        </>}
      />
      <div className="grid grid-kpi">
        <KpiCard icon="receipt" value={formatMoney(s.salesToday)} label="Today's sales" chip={<Badge tone={change >= 0 ? "good" : "act"}>{change >= 0 ? "↑" : "↓"} {Math.abs(change)}%</Badge>} foot={`vs. last week · ${s.billsToday} bills`} onOpen={() => go("reports")} />
        <KpiCard icon="clock" value={formatMoney(s.expiring90Value)} label="Expiring in 90 days" chip={<Badge tone="watch">{s.expiring90Batches} batches</Badge>} foot="return or sell first" onOpen={() => go("expiry")} />
        <KpiCard icon="truck" value={formatMoney(s.supplierDue7Days)} label="Supplier dues (7 days)" chip={<Badge tone="good">{s.supplierDueCount} distributors</Badge>} foot={dues[0] ? `next: ${dues[0].name}` : undefined} onOpen={() => go("suppliers")} />
        <KpiCard icon="users" value={formatMoney(s.customerCredit)} label="Customer baki" chip={<Badge tone="watch">{s.customersOver30Days} over 30 days</Badge>} foot={`${s.customersWithCredit} customers`} onOpen={() => go("customers")} />
      </div>

      <SalesTrendChart days={trend} />

      <div className="grid grid-main-side">
        <Card title="Expiring within 90 days" isFlush actions={<Button size="sm" onClick={() => go("expiry")}>View all</Button>}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Medicine</th><th>Batch</th><th>Left</th><th className="right">Qty</th><th className="right">Value</th></tr></thead>
              <tbody>
                {expiring.map((b) => {
                  const m = byId.get(b.medicineId);
                  if (!m) return null;
                  return (
                    <tr key={b.id} className="is-clickable" onClick={() => go("stock", b.id)}>
                      <td className="strong">{m.brand} {m.strength}</td>
                      <td className="muted">{b.batchNo}<br /><small>{formatMonthYear(b.expiry)}</small></td>
                      <td><ExpiryBadge expiry={b.expiry} today={s.today} /></td>
                      <td className="right num">{describeQuantity(m.ladder, b.quantity)}</td>
                      <td className="right num strong">{formatMoney(priceForBaseUnits(m.ladder, b.mrpPerPack, b.quantity))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Supplier dues" actions={<Button size="sm" onClick={() => go("suppliers")}>Ledger</Button>}>
          <div className="list">
            {dues.map((x) => (
              <div key={x.id} className="list-row">
                <span className="initials">{x.shortCode}</span>
                <div className="grow"><strong>{x.name}</strong><small>Due {x.nextDue ? `${formatWeekdayDayMonth(x.nextDue.on)} · in ${daysBetween(s.today, x.nextDue.on)} days` : "—"}</small></div>
                <strong className="num">{formatMoney(x.nextDue?.amount ?? 0)}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Low stock" subtitle="Below the reorder level you set for each medicine" actions={<Button size="sm" onClick={() => go("stock")}>All stock</Button>}>
        <div className="list">
          {lowStock.map((m) => {
            const have = stock.get(m.id) ?? 0;
            const pct = Math.min(PERCENT, Math.round((have / m.reorderLevel) * PERCENT));
            return (
              <div key={m.id} className="list-row">
                <div className="grow"><strong>{m.brand} {m.strength}</strong><small>Reorder at {describeQuantity(m.ladder, m.reorderLevel)} · rack {m.rack}</small></div>
                <span className="meter is-low" aria-hidden="true"><span style={{ width: `${Math.max(pct, 4)}%` }} /></span>
                <strong className="num" style={{ color: "var(--act-ink)", minWidth: 90, textAlign: "right" }}>{describeQuantity(m.ladder, have)}</strong>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
