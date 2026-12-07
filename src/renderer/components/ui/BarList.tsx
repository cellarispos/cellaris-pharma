import React from "react";

export interface BarItem {
  readonly label: string;
  readonly value: number;
  readonly display: string;
  readonly note?: string;
}

/** Horizontal bars for a few named values; the label and number are always written out. */
export const BarList: React.FC<{ readonly items: readonly BarItem[]; readonly label: string }> = ({ items, label }) => {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="bar-list" aria-label={label}>
      {items.map((i) => (
        <li key={i.label}>
          <div className="bar-list-head"><span>{i.label}{i.note && <small className="muted"> · {i.note}</small>}</span><strong className="num">{i.display}</strong></div>
          <span className="bar-track" aria-hidden="true"><span style={{ width: `${Math.max(2, (i.value / max) * 100)}%` }} /></span>
        </li>
      ))}
    </ul>
  );
};
