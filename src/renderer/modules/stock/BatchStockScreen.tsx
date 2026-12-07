import React, { useMemo, useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { formatMonthYear } from "@shared/core/time";
import type { Batch, MovementKind } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import { expiryBucket } from "@shared/pharmacy/expiry";
import { describeQuantity, priceForBaseUnits } from "@shared/pharmacy/units";
import { useApp } from "../../app/shell/app-store";
import { Badge, type Tone } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PageHeader } from "../../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { TODAY } from "../../services/mock/seed";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

type StatusFilter = "all" | "sellable" | "near" | "blocked";
const STATUS_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "sellable", label: "All sellable" }, { value: "near", label: "Near expiry (≤ 90 days)" }, { value: "blocked", label: "Quarantine / expired" }, { value: "all", label: "Everything" }
];
const MOVEMENT_LABEL: Record<MovementKind, string> = { received: "Received", sold: "Sold", "customer-return": "Customer return", "supplier-return": "Returned to distributor", adjustment: "Adjustment", expired: "Written off" };

function status(b: Batch, m: Medicine): { label: string; tone: Tone } {
  const bucket = expiryBucket(b.expiry, TODAY);
  if (b.status === "quarantine" || bucket === "expired") return { label: "Quarantine", tone: "act" };
  if (m.schedule === "controlled") return { label: "Controlled", tone: "info" };
  if (bucket === "within30" || bucket === "within90") return { label: "Near expiry", tone: "watch" };
  if (b.quantity < m.reorderLevel) return { label: "Low stock", tone: "watch" };
  return { label: "OK", tone: "good" };
}

function matches(filter: StatusFilter, b: Batch): boolean {
  const bucket = expiryBucket(b.expiry, TODAY);
  const isBlocked = b.status !== "sellable" || bucket === "expired";
  if (filter === "all") return true;
  if (filter === "blocked") return isBlocked;
  if (filter === "near") return !isBlocked && (bucket === "within30" || bucket === "within90");
  return !isBlocked;
}

async function load() {
  const [batches, medicines, suppliers] = await Promise.all([call("batches:list", {}), call("medicines:list", { query: "" }), call("suppliers:list")]);
  return { batches, medicines, suppliers };
}

export const BatchStockScreen: React.FC = () => {
  const focusId = useApp((s) => s.focusId);
  const go = useApp((s) => s.go);
  const { data, error, isLoading, reload } = useApi(load);
  const [filter, setFilter] = useState<StatusFilter>("sellable");
  const [supplier, setSupplier] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(focusId);
  const movements = useApi(() => (selected ? call("batches:movements", { batchId: selected }) : Promise.resolve([])), [selected]);

  const byId = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);
  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (isLoading || !data) return <div className="screen"><PageHeader title="Batch stock" /><SkeletonRows rows={8} /></div>;

  const q = query.trim().toLowerCase();
  const rows = data.batches
    .filter((b) => byId.has(b.medicineId))
    .filter((b) => (focusId && byId.has(focusId) ? b.medicineId === focusId || b.id === selected : true))
    .filter((b) => matches(filter, b) && (supplier === "all" || b.supplierId === supplier))
    .filter((b) => { const m = byId.get(b.medicineId); return !q || `${m?.brand} ${m?.salt} ${b.batchNo}`.toLowerCase().includes(q); })
    .sort((a, b) => (byId.get(a.medicineId)?.brand ?? "").localeCompare(byId.get(b.medicineId)?.brand ?? "") || a.expiry.localeCompare(b.expiry));
  const cost = sumPaisa(data.batches.map((b) => { const m = byId.get(b.medicineId); return m ? priceForBaseUnits(m.ladder, b.costPerPack, b.quantity) : 0; }));
  const retail = sumPaisa(data.batches.map((b) => { const m = byId.get(b.medicineId); return m ? priceForBaseUnits(m.ladder, b.mrpPerPack, b.quantity) : 0; }));
  const picked = data.batches.find((b) => b.id === selected);
  const pickedMed = picked ? byId.get(picked.medicineId) : undefined;

  return (
    <div className="screen">
      <PageHeader title="Batch stock" summary={`${data.batches.length} batches · ${formatMoney(cost)} at cost · ${formatMoney(retail)} at printed price`}
        actions={<><Button onClick={() => go("adjust")}>Count & adjust</Button><Button variant="primary" onClick={() => go("receive")}>Receive stock</Button></>} />
      <div className="toolbar">
        <Field label="Search" className="grow">{(id) => <input id={id} className="input" placeholder="Medicine, batch or salt" value={query} onChange={(e) => setQuery(e.target.value)} />}</Field>
        <Field label="Status">{(id) => <select id={id} className="select" value={filter} onChange={(e) => setFilter(e.target.value as StatusFilter)}>{STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}</Field>
        <Field label="Supplier">{(id) => <select id={id} className="select" value={supplier} onChange={(e) => setSupplier(e.target.value)}><option value="all">All suppliers</option>{data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}</Field>
        {focusId && byId.has(focusId) && <Button variant="ghost" onClick={() => go("stock")}>Show all medicines</Button>}
      </div>
      <div className="grid grid-main-side" style={{ alignItems: "start" }}>
        <Card isFlush>
          {rows.length === 0 ? <EmptyState title="No batches match" hint="Change the filters above." /> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th className="right">Qty</th><th className="right">Cost</th><th className="right">Printed</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map((b) => {
                    const m = byId.get(b.medicineId);
                    if (!m) return null;
                    const st = status(b, m);
                    return (
                      <tr key={b.id} aria-selected={b.id === selected}>
                        <td className="strong">{m.brand} {m.strength}</td>
                        <td><button type="button" className="btn btn-ghost btn-sm" style={{ textDecoration: "underline", color: "var(--brand-ink)", padding: 0, height: "auto" }} onClick={() => setSelected(b.id)}>{b.batchNo}</button></td>
                        <td className="num">{formatMonthYear(b.expiry)}</td>
                        <td className="right num">{describeQuantity(m.ladder, b.quantity)}</td>
                        <td className="right num">{formatMoney(priceForBaseUnits(m.ladder, b.costPerPack, b.quantity))}</td>
                        <td className="right num">{formatMoney(priceForBaseUnits(m.ladder, b.mrpPerPack, b.quantity))}</td>
                        <td><Badge tone={st.tone}>{st.label}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title={picked ? `Movement log · ${picked.batchNo}` : "Movement log"} subtitle={pickedMed ? `${pickedMed.brand} ${pickedMed.strength} · every change with user and reason` : "Pick a batch number to see every change to it."}>
          {picked && pickedMed && (
            <div className="list">
              {(movements.data ?? []).map((mv) => (
                <div key={mv.id} className="list-row">
                  <div className="grow"><strong>{MOVEMENT_LABEL[mv.kind]}</strong><small>{mv.note} · {mv.at} · {mv.by}</small></div>
                  <strong className="num" style={{ color: mv.delta >= 0 ? "var(--good-ink)" : "var(--act-ink)" }}>{mv.delta >= 0 ? "+" : "−"}{describeQuantity(pickedMed.ladder, Math.abs(mv.delta))}</strong>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
