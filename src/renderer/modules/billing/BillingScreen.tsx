import React, { useEffect, useMemo, useRef, useState } from "react";
import { formatMoney, rupees } from "@shared/core/money";
import { formatMonthYear } from "@shared/core/time";
import type { Batch } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import type { PaymentMethod } from "@shared/contracts/sale";
import { fefoOrder } from "@shared/pharmacy/fefo";
import { describeQuantity, unitPrice } from "@shared/pharmacy/units";
import { ExpiryBadge } from "../../components/pharmacy/ExpiryBadge";
import { ScheduleBadge } from "../../components/pharmacy/ScheduleBadge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";
import { Segmented } from "../../components/ui/Segmented";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call, friendlyError } from "../../services/api";
import { useApi } from "../../services/useApi";
import { cartTotals, needsPrescription, priceLine, type PricedLine } from "./cart-math";
import { MedicinePicker } from "./MedicinePicker";
import { useCart } from "./cart-store";

const PAYMENTS: ReadonlyArray<{ value: PaymentMethod; label: string }> = [
  { value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "easypaisa", label: "Easypaisa" }, { value: "jazzcash", label: "JazzCash" }, { value: "credit", label: "Baki" }
];

async function loadBilling() {
  const [medicines, batches, customers] = await Promise.all([call("medicines:list", { query: "" }), call("batches:list", {}), call("customers:list")]);
  return { medicines, batches, customers };
}

function sellableStock(batches: readonly Batch[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const b of fefoOrder(batches.map((x) => ({ ...x, isSellable: x.status === "sellable" })), TODAY)) totals.set(b.medicineId, (totals.get(b.medicineId) ?? 0) + b.quantity);
  return totals;
}

const CartRow: React.FC<{ readonly line: PricedLine; readonly batch: Batch | undefined; readonly available: number }> = ({ line, batch, available }) => {
  const { setQuantity, setUnit, setDiscount, remove } = useCart();
  const m = line.medicine;
  const isShort = line.baseQuantity > available;
  return (
    <tr>
      <td>
        <div className="strong">{m.brand} {m.strength} <ScheduleBadge schedule={m.schedule} /></div>
        <small className="muted">{batch ? <>Batch {batch.batchNo} · exp {formatMonthYear(batch.expiry)} </> : "No sellable batch "}{batch && <ExpiryBadge expiry={batch.expiry} today={TODAY} />}</small>
        {isShort && <div style={{ color: "var(--act-ink)", fontSize: 12 }}>Only {describeQuantity(m.ladder, available)} in stock</div>}
      </td>
      <td style={{ width: 150 }}>
        <div style={{ display: "flex", gap: 6 }}>
          <input className="input input-qty" type="number" min={1} aria-label={`Quantity of ${m.brand}`} value={line.quantity} onChange={(e) => setQuantity(m.id, Number(e.target.value))} />
          <select className="select" style={{ height: 36, padding: "0 8px" }} aria-label={`Unit for ${m.brand}`} value={line.unitLevel} onChange={(e) => setUnit(m.id, Number(e.target.value))}>
            {m.ladder.map((lv, i) => <option key={lv.unit} value={i}>{lv.unit}</option>)}
          </select>
        </div>
      </td>
      <td className="right num">{formatMoney(unitPrice(m.ladder, m.mrpPerPack, line.unitLevel))}</td>
      <td style={{ width: 80 }}><input className="input" style={{ height: 36, textAlign: "right" }} type="number" min={0} max={100} aria-label={`Discount percent for ${m.brand}`} value={line.discountPercent} onChange={(e) => setDiscount(m.id, Number(e.target.value))} /></td>
      <td className="right num strong">{formatMoney(line.net)}</td>
      <td style={{ width: 44 }}><button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${m.brand}`} onClick={() => remove(m.id)}><Icon name="trash" size={16} /></button></td>
    </tr>
  );
};

export const BillingScreen: React.FC = () => {
  const { data, error, isLoading, reload } = useApi(loadBilling);
  const cart = useCart();
  const showToast = useToast((s) => s.show);
  const [isPaying, setIsPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const payNow = useRef<(() => void) | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "F9") { e.preventDefault(); payNow.current?.(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const byId = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);
  const stock = useMemo(() => sellableStock(data?.batches ?? []), [data]);
  const firstBatch = useMemo(() => {
    const map = new Map<string, Batch>();
    for (const b of fefoOrder((data?.batches ?? []).map((x) => ({ ...x, isSellable: x.status === "sellable" })), TODAY)) if (!map.has(b.medicineId)) map.set(b.medicineId, b);
    return map;
  }, [data]);

  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (isLoading || !data) return <div className="screen"><PageHeader title="New bill" /><SkeletonRows rows={6} /></div>;

  const priced = cart.lines.flatMap((l) => { const m = byId.get(l.medicineId); return m ? [priceLine(l, m)] : []; });
  const totals = cartTotals(priced);
  const needsRx = priced.some((l) => needsPrescription(l.medicine));
  const hasShortage = priced.some((l) => l.baseQuantity > (stock.get(l.medicineId) ?? 0));
  const isCredit = cart.payment === "credit";
  const change = cart.tendered - totals.total;
  const canPay = priced.length > 0 && !hasShortage && (isCredit ? cart.customerId !== null : cart.tendered >= totals.total) && (!needsRx || cart.prescriptionRef.trim().length > 0);

  const checkout = async () => {
    setIsPaying(true); setPayError(null);
    try {
      const receipt = await call("sales:checkout", {
        lines: priced.map((l) => ({ medicineId: l.medicineId, quantity: l.baseQuantity, unitLevel: l.unitLevel, discountPercent: l.discountPercent })),
        customerId: cart.customerId, payment: cart.payment, tendered: isCredit ? 0 : cart.tendered, prescriptionRef: cart.prescriptionRef || undefined
      });
      showToast(`Bill ${receipt.billNo} saved · ${formatMoney(receipt.total)}${receipt.change > 0 ? ` · give back ${formatMoney(receipt.change)}` : ""}`);
      cart.clear(); reload();
    } catch (e) { setPayError(friendlyError(e)); }
    finally { setIsPaying(false); }
  };

  payNow.current = canPay && !isPaying ? () => { void checkout(); } : null;

  return (
    <div className="screen">
      <PageHeader title="New bill" summary="Batches are picked first-expiry-first-out. Expired or quarantined stock is never sold." actions={<Button variant="ghost" onClick={cart.clear} disabled={cart.lines.length === 0}>Clear bill</Button>} />
      <div className="grid grid-main-side" style={{ alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <MedicinePicker medicines={data.medicines} stock={stock} onPick={cart.add} />
          <Card isFlush title={`Cart · ${totals.items} ${totals.items === 1 ? "item" : "items"}`}>
            {priced.length === 0 ? <EmptyState title="Cart is empty" hint="Search a medicine above and press Enter to add it." /> : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Medicine</th><th>Qty</th><th className="right">Rate</th><th className="right">Disc %</th><th className="right">Amount</th><th><span className="sr-only">Remove</span></th></tr></thead>
                  <tbody>{priced.map((l) => <CartRow key={l.medicineId} line={l} batch={firstBatch.get(l.medicineId)} available={stock.get(l.medicineId) ?? 0} />)}</tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <Card title="Payment">
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="list">
              <div className="list-row"><span className="grow muted">Items total</span><span className="num">{formatMoney(totals.gross)}</span></div>
              <div className="list-row"><span className="grow muted">Discount</span><span className="num">{formatMoney(-totals.discount)}</span></div>
              <div className="list-row"><strong className="grow" style={{ fontSize: 16 }}>To pay</strong><strong className="num" style={{ fontSize: 26 }}>{formatMoney(totals.total)}</strong></div>
            </div>
            <Segmented label="Payment method" value={cart.payment} onChange={cart.setPayment} options={PAYMENTS} isGrid />
            {isCredit ? (
              <Field label="Customer (baki)" hint="The bill is added to this customer's ledger">
                {(id) => <select id={id} className="select" value={cart.customerId ?? ""} onChange={(e) => cart.setCustomer(e.target.value || null)}><option value="">Choose customer…</option>{data.customers.map((c) => <option key={c.id} value={c.id}>{c.name} · owes {formatMoney(c.balance)}</option>)}</select>}
              </Field>
            ) : (
              <Field label="Cash received" hint={cart.tendered > 0 ? (change >= 0 ? `Give back ${formatMoney(change)}` : `${formatMoney(-change)} short`) : "Enter what the customer hands over"}>
                {(id, note) => <input id={id} aria-describedby={note} className="input input-lg num" inputMode="decimal" placeholder="Rs 0" value={cart.tendered ? cart.tendered / 100 : ""} onChange={(e) => cart.setTendered(rupees(Number(e.target.value.replace(/[^\d.]/g, "")) || 0))} />}
              </Field>
            )}
            {needsRx && (
              <Field label="Prescription" hint="Rx medicines in the cart: note the doctor or slip number">
                {(id, note) => <input id={id} aria-describedby={note} className="input" placeholder="e.g. Dr. Saleem · slip 0412" value={cart.prescriptionRef} onChange={(e) => cart.setPrescriptionRef(e.target.value)} />}
              </Field>
            )}
            {payError && <ErrorState message={payError} />}
            <Button variant="primary" size="lg" isBlock disabled={!canPay || isPaying} onClick={checkout} shortcut="F9">{isPaying ? "Saving…" : isCredit ? "Save as baki" : "Take payment"}</Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
