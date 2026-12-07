import React from "react";
import { formatMoney } from "@shared/core/money";
import { formatDayMonth } from "@shared/core/time";
import type { LedgerEntry } from "@shared/contracts/ledger";
import { EmptyState } from "../ui/States";

interface LedgerTableProps {
  readonly entries: readonly LedgerEntry[];
  readonly debitLabel: string;
  readonly creditLabel: string;
}

/** Newest first, with the running balance after each line. */
export const LedgerTable: React.FC<LedgerTableProps> = ({ entries, debitLabel, creditLabel }) => {
  if (entries.length === 0) return <EmptyState title="No entries yet" />;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Date</th><th>Entry</th><th className="right">{debitLabel}</th><th className="right">{creditLabel}</th><th className="right">Balance</th></tr></thead>
        <tbody>
          {[...entries].reverse().map((e) => (
            <tr key={e.id}>
              <td className="muted num">{formatDayMonth(e.date)}</td>
              <td className="strong">{e.description}</td>
              <td className="right num">{e.debit ? formatMoney(e.debit) : ""}</td>
              <td className="right num" style={{ color: "var(--good-ink)" }}>{e.credit ? formatMoney(e.credit) : ""}</td>
              <td className="right num strong">{formatMoney(e.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
