import React, { useMemo, useState } from "react";
import { formatMoney, mulDiv, sumPaisa } from "@shared/core/money";
import { formatDayMonth } from "@shared/core/time";
import { RETURN_REASONS, type Bill, type ReturnReason } from "@shared/contracts/bill";
import type { Batch } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import { describeQuantity } from "@shared/pharmacy/units";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { Icon } from "../../components/ui/Icon";
import { Segmented } from "../../components/ui/Segmented";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { call, friendlyError } from "../../services/api";
import { useApi } from "../../services/useApi";

type RefundAs = "cash" | "reduce-baki";
const RECENT_BILLS = 5;

interface Props { readonly medicines: ReadonlyMap<string, Medicine>; readonly batches: ReadonlyMap<string, Batch>; }

export const CustomerReturnPanel: React.FC<Props> = ({ medicines, batches }) => {
  const showToast = useToast((s) => s.show);
  const recent = useApi(() => call("sales:recent-bills", { limit: RECENT_BILLS }));
  const [billNo, setBillNo] = useState("");
  const [bill, setBill] = useState<Bill | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason>(RETURN_REASONS[0]);
  const [refundAs, setRefundAs] = useState<RefundAs>("cash");
  const [error, setError] = useState<string | null>(null);

  const open = (b: Bill | null) => { setBill(b); setNotFound(b === null); setQty({}); setError(null); setRefundAs(b?.customerId ? "reduce-baki" : "cash"); };
  const find = async (e: React.FormEvent) => { e.preventDefault(); if (billNo.trim()) open(await call("sales:find-bill", { billNo })); };

  const refund = useMemo(() => (bill ? sumPaisa(bill.lines.map((l) => mulDiv(l.net, qty[l.batchId] ?? 0, l.quantity))) : 0), [bill, qty]);
  const chosen = bill ? bill.lines.filter((l) => (qty[l.batchId] ?? 0) > 0) : [];

  const submit = async () => {
    if (!bill) return;
    try {
      const res = await call("returns:customer", { billId: bill.id, reason, refundAs, lines: chosen.map((l) => ({ batchId: l.batchId, quantity: qty[l.batchId] })) });
      showToast(`${res.noteNo} saved · ${refundAs === "cash" ? "give back" : "baki reduced by"} ${formatMoney(res.amount)}`);
      open(await call("sales:find-bill", { billNo: bill.billNo }));
    } catch (e) { setError(friendlyError(e)); }
  };

  return (
    <div className="grid grid-main-side" style={{ alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
        <form className="toolbar" onSubmit={find}>
          <Field label="Bill number" className="grow" hint="Printed at the top of the receipt, e.g. B-10391 or just 10391">
            {(id, note) => <div className="input-with-icon"><Icon name="receipt" /><input id={id} aria-describedby={note} className="input" value={billNo} onChange={(e) => setBillNo(e.target.value)} placeholder="B-10391" /></div>}
          </Field>
          <Button type="submit" variant="primary">Find bill</Button>
        </form>
        {notFound && <div className="banner banner-watch" role="status">No bill with that number. Check the receipt, or pick from recent bills.</div>}
        {bill ? (
          <Card isFlush title={`Bill ${bill.billNo}`} subtitle={`${formatDayMonth(bill.date)} · ${bill.time} · sold by ${bill.soldBy} · ${bill.payment === "credit" ? "baki" : bill.payment}`}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Medicine</th><th>Batch</th><th className="right">Sold</th><th>Return (smallest units)</th><th className="right">Refund</th></tr></thead>
                <tbody>
                  {bill.lines.map((l) => {
                    const m = medicines.get(l.medicineId);
                    const left = l.quantity - l.returned;
                    if (!m) return null;
                    return (
                      <tr key={l.batchId}>
                        <td className="strong">{m.brand} {m.strength}</td>
                        <td className="muted">{batches.get(l.batchId)?.batchNo}</td>
                        <td className="right num">{describeQuantity(m.ladder, l.quantity)}{l.returned > 0 && <><br /><small className="muted">{describeQuantity(m.ladder, l.returned)} already back</small></>}</td>
                        <td>
                          <input className="input input-qty" type="number" min={0} max={left} disabled={left === 0} aria-label={`Return quantity of ${m.brand}`} value={qty[l.batchId] ?? 0}
                            onChange={(e) => setQty((q) => ({ ...q, [l.batchId]: Math.min(left, Math.max(0, Math.floor(Number(e.target.value)) || 0)) }))} />
                          <small className="muted"> {m.ladder[m.ladder.length - 1].plural} · max {left}</small>
                        </td>
                        <td className="right num strong">{formatMoney(mulDiv(l.net, qty[l.batchId] ?? 0, l.quantity))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        ) : !notFound && (
          <Card title="Recent bills" isFlush>
            <div className="pick-list">
              {(recent.data ?? []).map((b) => (
                <button key={b.id} type="button" className="pick-item" onClick={() => { setBillNo(b.billNo); open(b); }}>
                  <span><strong>{b.billNo}</strong><small>{formatDayMonth(b.date)} · {b.time} · {b.lines.length} items · {b.soldBy}</small></span>
                  <strong className="num">{formatMoney(sumPaisa(b.lines.map((l) => l.net)))}</strong>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>
      <Card title="Refund">
        {!bill ? <EmptyState title="Find the bill first" hint="Returns are taken only against a bill, so stock goes back to the right batch." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="list-row" style={{ borderTop: 0 }}><strong className="grow">Refund</strong><strong className="num" style={{ fontSize: 26 }}>{formatMoney(refund)}</strong></div>
            <Field label="Reason">{(id) => <select id={id} className="select" value={reason} onChange={(e) => setReason(e.target.value as ReturnReason)}>{RETURN_REASONS.map((r) => <option key={r}>{r}</option>)}</select>}</Field>
            <Segmented label="Refund as" value={refundAs} onChange={setRefundAs} options={bill.customerId ? [{ value: "reduce-baki", label: "Reduce baki" }, { value: "cash", label: "Cash back" }] : [{ value: "cash", label: "Cash back" }]} />
            <small className="muted">Returned packs go back into stock in batch {chosen.map((l) => batches.get(l.batchId)?.batchNo).join(", ") || "—"}.</small>
            {error && <ErrorState message={error} />}
            <Button variant="primary" size="lg" isBlock disabled={chosen.length === 0} onClick={submit}>Save return</Button>
          </div>
        )}
      </Card>
    </div>
  );
};
