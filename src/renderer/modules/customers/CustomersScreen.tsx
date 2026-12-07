import React, { useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import { daysBetween } from "@shared/core/time";
import type { Customer } from "@shared/contracts/party";
import { LedgerTable } from "../../components/pharmacy/LedgerTable";
import { PaymentDialog } from "../../components/pharmacy/PaymentDialog";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";
import { ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

const OVERDUE_DAYS = 30;
const PERCENT = 100;
const LIMIT_WARN_PERCENT = 80;

function daysOwed(c: Customer): number {
  return c.oldestDueOn ? daysBetween(c.oldestDueOn, TODAY) : 0;
}

function reminderText(c: Customer, store: string): string {
  return `Assalam-o-Alaikum ${c.name}, ${store} par aap ka baqaya ${formatMoney(c.balance)} hai. Meharbani kar ke jald ada kar dein. Shukriya!`;
}

export const CustomersScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const list = useApi(() => call("customers:list"));
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [isReceiving, setIsReceiving] = useState(false);
  const customerId = pickedId ?? list.data?.[0]?.id ?? null;
  const ledger = useApi(() => (customerId ? call("customers:ledger", { customerId }) : Promise.resolve([])), [customerId]);

  if (list.error) return <div className="screen"><ErrorState message={list.error} onRetry={list.reload} /></div>;
  if (!list.data) return <div className="screen"><PageHeader title="Customers" /><SkeletonRows rows={6} /></div>;

  const all = [...list.data].sort((a, b) => b.balance - a.balance);
  const shown = all.filter((c) => !query.trim() || `${c.name} ${c.phone}`.toLowerCase().includes(query.toLowerCase()));
  const total = sumPaisa(all.map((c) => c.balance));
  const overdue = all.filter((c) => c.balance > 0 && daysOwed(c) > OVERDUE_DAYS);
  const cur = all.find((c) => c.id === customerId) ?? all[0];
  const usedPct = cur.creditLimit ? Math.round((cur.balance / cur.creditLimit) * PERCENT) : 0;

  const copyReminder = async () => {
    const text = reminderText(cur, "Al-Shifa Medical Store");
    try { await navigator.clipboard.writeText(text); showToast("Reminder copied: paste it in WhatsApp"); }
    catch { showToast(text); }
  };

  return (
    <div className="screen">
      <PageHeader title="Customers (baki)" summary={`Customers owe you ${formatMoney(total)} · ${overdue.length} unpaid for more than ${OVERDUE_DAYS} days`} actions={<Button variant="primary" icon="plus" onClick={() => showToast("Add customer opens in the next step")}>Add customer</Button>} />
      <div className="master-detail">
        <div className="card card-flush">
          <div style={{ padding: 12 }}>
            <div className="input-with-icon"><Icon name="search" /><input className="input" aria-label="Search customers" placeholder="Name or phone" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          </div>
          <nav className="pick-list" aria-label="Customers">
            {shown.map((c) => (
              <button key={c.id} type="button" className="pick-item" aria-current={c.id === cur.id} onClick={() => setPickedId(c.id)}>
                <span><strong>{c.name}</strong><small>{c.balance === 0 ? "Clear" : `Oldest unpaid ${daysOwed(c)} days`}</small></span>
                <span style={{ textAlign: "right" }}><strong className="num">{formatMoney(c.balance)}</strong>{daysOwed(c) > OVERDUE_DAYS && <><br /><Badge tone="act">Over {OVERDUE_DAYS} days</Badge></>}</span>
              </button>
            ))}
          </nav>
        </div>
        <Card title={cur.name} subtitle={cur.phone} actions={<div className="page-actions"><Button onClick={copyReminder} disabled={cur.balance === 0}>Copy WhatsApp reminder</Button><Button variant="primary" disabled={cur.balance === 0} onClick={() => setIsReceiving(true)}>Receive payment</Button></div>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="stat-tiles">
              <div className="stat-tile"><span>Owes you</span><strong className="num">{formatMoney(cur.balance)}</strong></div>
              <div className={`stat-tile ${daysOwed(cur) > OVERDUE_DAYS ? "is-watch" : ""}`}><span>Oldest unpaid</span><strong>{cur.oldestDueOn ? `${daysOwed(cur)} days` : "—"}</strong></div>
              <div className={`stat-tile ${usedPct >= LIMIT_WARN_PERCENT ? "is-watch" : ""}`}><span>Credit limit</span><strong className="num">{formatMoney(cur.creditLimit)} · {usedPct}% used</strong></div>
            </div>
            {ledger.data ? <LedgerTable entries={ledger.data} debitLabel="Bill" creditLabel="Received" /> : <SkeletonRows />}
          </div>
        </Card>
      </div>
      {isReceiving && (
        <PaymentDialog title={`Receive from ${cur.name}`} partyId={cur.id} balance={cur.balance} suggested={cur.balance} confirmLabel="Save payment" onClose={() => setIsReceiving(false)}
          onSubmit={async (input) => { await call("customers:receive", input); setIsReceiving(false); showToast(`Received ${formatMoney(input.amount)} from ${cur.name}`); list.reload(); ledger.reload(); }} />
      )}
    </div>
  );
};
