import React, { useMemo, useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { formatMonthYear } from "@shared/core/time";
import type { Batch } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import { ADJUST_REASONS, type AdjustReason } from "@shared/contracts/stock-count";
import { countDifference, countState, type CountState } from "@shared/pharmacy/stock-count";
import { describeQuantity, priceForBaseUnits } from "@shared/pharmacy/units";
import { Badge, type Tone } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PageHeader } from "../../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { call, friendlyError } from "../../services/api";
import { useApi } from "../../services/useApi";

const STATE: Record<CountState, { label: string; tone: Tone }> = {
  pending: { label: "Not counted", tone: "neutral" }, match: { label: "Matches", tone: "good" }, short: { label: "Short", tone: "act" }, extra: { label: "Extra", tone: "watch" }
};
/** Above this value an owner has to approve the adjustment. */
const APPROVAL_LIMIT_PAISA = 500_000;

async function load() {
  const [medicines, batches] = await Promise.all([call("medicines:list", { query: "" }), call("batches:list", {})]);
  return { medicines, batches };
}

export const AdjustScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const { data, error, isLoading, reload } = useApi(load);
  const [rack, setRack] = useState("");
  const [counted, setCounted] = useState<Record<string, number | null>>({});
  const [reasons, setReasons] = useState<Record<string, AdjustReason>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const meds = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);

  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (isLoading || !data) return <div className="screen"><PageHeader title="Count & adjust" /><SkeletonRows rows={6} /></div>;

  const racks = [...new Set(data.medicines.map((m) => m.rack))].sort();
  const current = rack || racks[0];
  const rows = data.batches.filter((b) => meds.get(b.medicineId)?.rack === current && b.status === "sellable");
  const line = (b: Batch) => ({ system: b.quantity, counted: counted[b.id] ?? null });
  const diffValue = (b: Batch) => { const m = meds.get(b.medicineId); return m ? priceForBaseUnits(m.ladder, b.costPerPack, Math.abs(countDifference(line(b)))) * Math.sign(countDifference(line(b))) : 0; };
  const done = rows.filter((b) => counted[b.id] !== undefined && counted[b.id] !== null).length;
  const changed = rows.filter((b) => countDifference(line(b)) !== 0);
  const net = sumPaisa(changed.map(diffValue));
  const needsApproval = Math.abs(net) > APPROVAL_LIMIT_PAISA;

  const save = async () => {
    try {
      const res = await call("stock:adjust", { rack: current, lines: changed.map((b) => ({ batchId: b.id, counted: counted[b.id] ?? b.quantity, reason: reasons[b.id] ?? "Count difference" })) });
      showToast(`Rack ${current}: ${res.adjusted} ${res.adjusted === 1 ? "batch" : "batches"} corrected · ${formatMoney(net)} ${net < 0 ? "loss" : "gain"} logged`);
      setCounted({}); setReasons({}); reload();
    } catch (e) { setSaveError(friendlyError(e)); }
  };

  return (
    <div className="screen">
      <PageHeader title="Count & adjust" summary="Count one rack at a time. Only differences are saved, each with a reason, in the batch movement log." />
      <div className="toolbar">
        <Field label="Rack">{(id) => <select id={id} className="select" value={current} onChange={(e) => { setRack(e.target.value); setCounted({}); setReasons({}); }}>{racks.map((r) => <option key={r}>{r}</option>)}</select>}</Field>
        <span className="muted" style={{ paddingBottom: 10 }}>{done} of {rows.length} batches counted</span>
      </div>
      <Card isFlush>
        {rows.length === 0 ? <EmptyState title="No sellable stock on this rack" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Medicine</th><th>Batch</th><th className="right">System</th><th>Counted (smallest units)</th><th>Result</th><th>Reason</th><th className="right">Value</th></tr></thead>
              <tbody>
                {rows.map((b) => {
                  const m = meds.get(b.medicineId);
                  if (!m) return null;
                  const st = STATE[countState(line(b))];
                  const diff = countDifference(line(b));
                  return (
                    <tr key={b.id}>
                      <td className="strong">{m.brand} {m.strength}</td>
                      <td>{b.batchNo}<br /><small className="muted">{formatMonthYear(b.expiry)}</small></td>
                      <td className="right num">{describeQuantity(m.ladder, b.quantity)}<br /><small className="muted">{b.quantity} {m.ladder[m.ladder.length - 1].plural}</small></td>
                      <td><input className="input input-qty" style={{ width: 90 }} type="number" min={0} aria-label={`Counted ${m.brand} ${b.batchNo}`} value={counted[b.id] ?? ""} placeholder="—"
                        onChange={(e) => setCounted((c) => ({ ...c, [b.id]: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))) }))} /></td>
                      <td><Badge tone={st.tone}>{st.label}{diff !== 0 ? ` ${diff > 0 ? "+" : "−"}${Math.abs(diff)}` : ""}</Badge></td>
                      <td>{diff !== 0 && <select className="select" style={{ height: 36 }} aria-label={`Reason for ${m.brand}`} value={reasons[b.id] ?? "Count difference"} onChange={(e) => setReasons((r) => ({ ...r, [b.id]: e.target.value as AdjustReason }))}>{ADJUST_REASONS.map((r) => <option key={r}>{r}</option>)}</select>}</td>
                      <td className="right num" style={{ color: diff < 0 ? "var(--act-ink)" : undefined }}>{diff !== 0 ? formatMoney(diffValue(b)) : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {saveError && <ErrorState message={saveError} />}
      <div className="page-actions" style={{ justifyContent: "flex-end" }}>
        <span className="muted">{changed.length} {changed.length === 1 ? "difference" : "differences"} · net {formatMoney(net)} at cost{needsApproval ? " · needs owner approval" : ""}</span>
        <Button variant="primary" size="lg" disabled={changed.length === 0} onClick={save}>{needsApproval ? "Approve & save" : "Save adjustments"}</Button>
      </div>
    </div>
  );
};
