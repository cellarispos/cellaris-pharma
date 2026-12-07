import React, { useMemo, useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { daysBetween, formatWeekdayDayMonth } from "@shared/core/time";
import type { Medicine } from "@shared/contracts/medicine";
import { LedgerTable } from "../../components/pharmacy/LedgerTable";
import { PaymentDialog } from "../../components/pharmacy/PaymentDialog";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Tabs } from "../../components/ui/Segmented";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

type View = "ledger" | "rates";
const DUE_WINDOW_DAYS = 7;

export const SuppliersScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const list = useApi(() => call("suppliers:list"));
  const meds = useApi(() => call("medicines:list", { query: "" }));
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [view, setView] = useState<View>("ledger");
  const [isPaying, setIsPaying] = useState(false);
  const supplierId = pickedId ?? list.data?.[0]?.id ?? null;
  const ledger = useApi(() => (supplierId ? call("suppliers:ledger", { supplierId }) : Promise.resolve([])), [supplierId]);
  const rates = useApi(() => (supplierId ? call("suppliers:rates", { supplierId }) : Promise.resolve([])), [supplierId]);
  const byMed = useMemo(() => new Map<string, Medicine>((meds.data ?? []).map((m) => [m.id, m])), [meds.data]);

  if (list.error) return <div className="screen"><ErrorState message={list.error} onRetry={list.reload} /></div>;
  if (!list.data) return <div className="screen"><PageHeader title="Suppliers" /><SkeletonRows rows={6} /></div>;

  const suppliers = list.data;
  const owed = sumPaisa(suppliers.map((s) => s.balance));
  const dueWeek = sumPaisa(suppliers.filter((s) => s.nextDue && daysBetween(TODAY, s.nextDue.on) <= DUE_WINDOW_DAYS).map((s) => s.nextDue?.amount ?? 0));
  const cur = suppliers.find((s) => s.id === supplierId) ?? suppliers[0];
  const nameOf = (id: string | null) => suppliers.find((s) => s.id === id)?.name ?? "—";

  return (
    <div className="screen">
      <PageHeader title="Suppliers" summary={`You owe ${formatMoney(owed)} to ${suppliers.filter((s) => s.balance > 0).length} distributors · ${formatMoney(dueWeek)} due this week`} actions={<Button variant="primary" icon="plus" onClick={() => showToast("Add distributor opens in the next step")}>Add distributor</Button>} />
      <div className="master-detail">
        <nav className="card card-flush pick-list" aria-label="Distributors">
          {suppliers.map((s) => (
            <button key={s.id} type="button" className="pick-item" aria-current={s.id === cur.id} onClick={() => setPickedId(s.id)}>
              <span><strong>{s.name}</strong><small>{s.nextDue ? `${formatMoney(s.nextDue.amount)} due ${formatWeekdayDayMonth(s.nextDue.on)}` : "Nothing due"}</small></span>
              <strong className="num">{formatMoney(s.balance)}</strong>
            </button>
          ))}
        </nav>
        <Card title={cur.name} subtitle={`${cur.rep} · ${cur.phone}`} actions={<div className="page-actions"><Button onClick={() => showToast("Statement sent to print preview")}>Print statement</Button><Button variant="primary" disabled={cur.balance === 0} onClick={() => setIsPaying(true)}>Record payment</Button></div>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="stat-tiles">
              <div className="stat-tile"><span>Balance</span><strong className="num">{formatMoney(cur.balance)}</strong></div>
              <div className={`stat-tile ${cur.nextDue ? "is-watch" : ""}`}><span>Next due</span><strong className="num">{cur.nextDue ? `${formatMoney(cur.nextDue.amount)} · ${formatWeekdayDayMonth(cur.nextDue.on)}` : "—"}</strong></div>
              <div className="stat-tile"><span>Credit terms</span><strong>{cur.creditDays ? `${cur.creditDays} days` : "Advance"}</strong></div>
            </div>
            <Tabs label="Supplier view" value={view} onChange={setView} options={[{ value: "ledger", label: "Ledger" }, { value: "rates", label: "Rate compare" }]} />
            {view === "ledger" ? (ledger.data ? <LedgerTable entries={ledger.data} debitLabel="Bill" creditLabel="Paid / credit" /> : <SkeletonRows />) : (
              (rates.data ?? []).length === 0 ? <EmptyState title="No medicines bought from this distributor yet" /> : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Medicine</th><th className="right">This distributor</th><th className="right">Best other</th><th>Note</th></tr></thead>
                    <tbody>
                      {(rates.data ?? []).map((r) => {
                        const m = byMed.get(r.medicineId);
                        const isCheaperElsewhere = r.bestOther !== null && r.bestOther < r.thisSupplier;
                        return (
                          <tr key={r.medicineId}>
                            <td className="strong">{m ? `${m.brand} ${m.strength}` : r.medicineId}</td>
                            <td className="right num">{formatMoney(r.thisSupplier)}</td>
                            <td className="right num">{r.bestOther === null ? "—" : `${formatMoney(r.bestOther)} (${nameOf(r.bestOtherSupplierId)})`}</td>
                            <td>{isCheaperElsewhere ? <Badge tone="watch">{formatMoney(r.thisSupplier - (r.bestOther ?? 0))} cheaper elsewhere</Badge> : r.lastChangePercent > 0 ? <Badge tone="watch">Up {r.lastChangePercent}% since last bill</Badge> : r.bestOther === null ? <Badge>Only supplier</Badge> : <Badge tone="good">Best rate</Badge>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </Card>
      </div>
      {isPaying && (
        <PaymentDialog title={`Pay ${cur.name}`} partyId={cur.id} balance={cur.balance} suggested={cur.nextDue?.amount ?? cur.balance} confirmLabel="Record payment" onClose={() => setIsPaying(false)}
          onSubmit={async (input) => { await call("suppliers:pay", input); setIsPaying(false); showToast(`Paid ${formatMoney(input.amount)} to ${cur.name}`); list.reload(); ledger.reload(); }} />
      )}
    </div>
  );
};
