import React, { useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { formatMonthYear } from "@shared/core/time";
import type { Batch } from "@shared/contracts/batch";
import type { SupplierReturn } from "@shared/contracts/bill";
import type { Medicine } from "@shared/contracts/medicine";
import type { Supplier } from "@shared/contracts/party";
import { EXPIRY_WINDOWS, daysToExpiry } from "@shared/pharmacy/expiry";
import { describeQuantity, priceForBaseUnits } from "@shared/pharmacy/units";
import { ExpiryBadge } from "../../components/pharmacy/ExpiryBadge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call, friendlyError } from "../../services/api";

type Reason = SupplierReturn["reason"];
const REASONS: readonly Reason[] = ["Near expiry", "Expired", "Damaged", "Wrong item supplied"];

interface Props { readonly medicines: ReadonlyMap<string, Medicine>; readonly batches: readonly Batch[]; readonly suppliers: readonly Supplier[]; readonly onDone: () => void; }

/** Batches worth sending back: expired, quarantined, or within the 6-month return window. */
function returnable(b: Batch): boolean {
  return b.quantity > 0 && (b.status === "quarantine" || daysToExpiry(b.expiry, TODAY) <= EXPIRY_WINDOWS.plan);
}

export const SupplierReturnPanel: React.FC<Props> = ({ medicines, batches, suppliers, onDone }) => {
  const showToast = useToast((s) => s.show);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState<Reason>("Near expiry");
  const [error, setError] = useState<string | null>(null);
  const rows = batches.filter((b) => b.supplierId === supplierId && returnable(b)).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const chosen = rows.filter((b) => picked[b.id]);
  const valueOf = (b: Batch) => { const m = medicines.get(b.medicineId); return m ? priceForBaseUnits(m.ladder, b.costPerPack, b.quantity) : 0; };
  const total = sumPaisa(chosen.map(valueOf));

  const submit = async () => {
    try {
      const res = await call("returns:supplier", { supplierId, reason, lines: chosen.map((b) => ({ batchId: b.id, quantity: b.quantity })) });
      showToast(`${res.noteNo} saved · ${formatMoney(res.amount)} credit on the distributor's ledger`);
      setPicked({}); onDone();
    } catch (e) { setError(friendlyError(e)); }
  };

  return (
    <div className="grid grid-main-side" style={{ alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
        <div className="toolbar">
          <Field label="Distributor">{(id) => <select id={id} className="select" value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setPicked({}); }}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}</Field>
        </div>
        <Card isFlush title="Stock to send back" subtitle="Expired, quarantined, or expiring within 6 months, from this distributor">
          {rows.length === 0 ? <EmptyState title="Nothing to return to this distributor" /> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th><span className="sr-only">Pick</span></th><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Left</th><th className="right">Qty</th><th className="right">Cost value</th></tr></thead>
                <tbody>
                  {rows.map((b) => {
                    const m = medicines.get(b.medicineId);
                    if (!m) return null;
                    return (
                      <tr key={b.id} aria-selected={Boolean(picked[b.id])}>
                        <td><input type="checkbox" className="check" aria-label={`Return ${m.brand} ${b.batchNo}`} checked={Boolean(picked[b.id])} onChange={(e) => setPicked((p) => ({ ...p, [b.id]: e.target.checked }))} /></td>
                        <td className="strong">{m.brand} {m.strength}</td>
                        <td>{b.batchNo}</td>
                        <td className="num">{formatMonthYear(b.expiry)}</td>
                        <td><ExpiryBadge expiry={b.expiry} today={TODAY} /></td>
                        <td className="right num">{describeQuantity(m.ladder, b.quantity)}</td>
                        <td className="right num strong">{formatMoney(valueOf(b))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
      <Card title="Return note">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="list-row" style={{ borderTop: 0 }}><span className="grow muted">{chosen.length} batches</span><strong className="num" style={{ fontSize: 26 }}>{formatMoney(total)}</strong></div>
          <Field label="Reason">{(id) => <select id={id} className="select" value={reason} onChange={(e) => setReason(e.target.value as Reason)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>}</Field>
          <small className="muted">The rep signs the printed note. The amount is credited to the distributor's ledger and the stock leaves the shelf.</small>
          {error && <ErrorState message={error} />}
          <Button variant="primary" size="lg" isBlock disabled={chosen.length === 0} onClick={submit}>Save &amp; print return note</Button>
        </div>
      </Card>
    </div>
  );
};
