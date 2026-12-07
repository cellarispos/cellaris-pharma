import React, { useMemo, useState } from "react";
import { formatMoney } from "@shared/core/money";
import type { Medicine } from "@shared/contracts/medicine";
import type { ReportRange } from "@shared/contracts/report";
import { describeQuantity } from "@shared/pharmacy/units";
import { BarList } from "../../components/ui/BarList";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { KpiCard } from "../../components/ui/KpiCard";
import { PageHeader } from "../../components/ui/PageHeader";
import { Segmented } from "../../components/ui/Segmented";
import { ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

const RANGES: ReadonlyArray<{ value: ReportRange; label: string }> = [
  { value: "today", label: "Today" }, { value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }
];
const PERCENT = 100;
const TOP_COMPANIES = 6;

export const ReportsScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const [range, setRange] = useState<ReportRange>("7d");
  const [showTable, setShowTable] = useState(false);
  const report = useApi(() => call("reports:summary", { range }), [range]);
  const meds = useApi(() => call("medicines:list", { query: "" }));
  const byId = useMemo(() => new Map<string, Medicine>((meds.data ?? []).map((m) => [m.id, m])), [meds.data]);
  const r = report.data;
  const label = RANGES.find((x) => x.value === range)?.label.toLowerCase() ?? "";

  return (
    <div className="screen">
      <PageHeader title="Reports"
        summary={r ? `${label === "today" ? "Today" : `Last ${label}`}: ${formatMoney(r.sales)} sales from ${r.bills} bills, about ${formatMoney(r.profit)} profit.` : "Sales, profit and who sold what."}
        actions={<><Segmented label="Period" value={range} onChange={setRange} options={RANGES} /><Button onClick={() => showToast("XLSX export is saved through the desktop app (phase 2)")}>Export as XLSX</Button></>} />
      {report.error && <ErrorState message={report.error} onRetry={report.reload} />}
      {!r ? <SkeletonRows rows={8} /> : (
        <>
          <div className="grid grid-kpi">
            <KpiCard icon="receipt" value={formatMoney(r.sales)} label="Sales" foot={`${r.bills} bills`} />
            <KpiCard icon="reports" value={formatMoney(r.profit)} label="Profit (estimate)" foot={`${Math.round((r.profit / Math.max(r.sales, 1)) * PERCENT)}% margin`} />
            <KpiCard icon="billing" value={formatMoney(Math.round(r.sales / Math.max(r.bills, 1)))} label="Average bill" />
            <KpiCard icon="returns" value={formatMoney(r.returns)} label="Customer returns" />
          </div>
          <div className="grid grid-2">
            <Card title="How customers paid"><BarList label="Sales by payment method" items={r.byPayment.map((p) => ({ label: p.method, value: p.amount, display: formatMoney(p.amount) }))} /></Card>
            <Card title="Sales by staff"><BarList label="Sales by staff" items={r.byStaff.map((s) => ({ label: s.name, value: s.sales, display: formatMoney(s.sales), note: `${s.bills} bills` }))} /></Card>
          </div>
          <div className="grid grid-2">
            <Card title="Top medicines" subtitle="By sales value">
              <BarList label="Top medicines" items={r.topMedicines.map((t) => { const m = byId.get(t.medicineId); return { label: m ? `${m.brand} ${m.strength}` : t.medicineId, value: t.sales, display: formatMoney(t.sales), note: m ? describeQuantity(m.ladder, t.units) : undefined }; })} />
            </Card>
            <Card title="By company" subtitle="Which manufacturers bring the most sales">
              <BarList label="Sales by company" items={r.byCompany.slice(0, TOP_COMPANIES).map((c) => ({ label: c.company, value: c.sales, display: formatMoney(c.sales), note: `profit ${formatMoney(c.profit)}` }))} />
            </Card>
          </div>
          <div><Button variant="ghost" onClick={() => setShowTable((v) => !v)}>{showTable ? "Hide detailed table" : "Show detailed table"}</Button></div>
          {showTable && (
            <Card isFlush title="Medicine detail">
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Medicine</th><th>Company</th><th className="right">Sold</th><th className="right">Sales</th><th className="right">Profit</th></tr></thead>
                  <tbody>{r.topMedicines.map((t) => { const m = byId.get(t.medicineId); return m ? <tr key={t.medicineId}><td className="strong">{m.brand} {m.strength}</td><td className="muted">{m.company}</td><td className="right num">{describeQuantity(m.ladder, t.units)}</td><td className="right num">{formatMoney(t.sales)}</td><td className="right num strong">{formatMoney(t.profit)}</td></tr> : null; })}</tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
