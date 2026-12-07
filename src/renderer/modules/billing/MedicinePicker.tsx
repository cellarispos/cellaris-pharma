import React, { useEffect, useRef, useState } from "react";
import { formatMoney } from "@shared/core/money";
import type { Medicine } from "@shared/contracts/medicine";
import { searchMedicines } from "@shared/pharmacy/medicine-search";
import { describeQuantity, unitPrice } from "@shared/pharmacy/units";
import { ScheduleBadge } from "../../components/pharmacy/ScheduleBadge";
import { Icon } from "../../components/ui/Icon";

const RESULTS = 6;

interface MedicinePickerProps {
  readonly medicines: readonly Medicine[];
  readonly stock: ReadonlyMap<string, number>;
  readonly onPick: (medicine: Medicine) => void;
}

/** Type brand or salt, ↑/↓ to move, Enter to add. Focus returns here after each add. */
export const MedicinePicker: React.FC<MedicinePickerProps> = ({ medicines, stock, onPick }) => {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = query.trim() ? searchMedicines(medicines, query, RESULTS) : [];

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setCursor(0); }, [query]);

  const pick = (m: Medicine) => { onPick(m); setQuery(""); input.current?.focus(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    if (e.key === "Enter" && results[cursor]) { e.preventDefault(); pick(results[cursor]); }
    if (e.key === "Escape") setQuery("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="input-with-icon">
        <Icon name="search" />
        <input ref={input} className="input input-lg" placeholder="Type brand or salt, or scan…" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey}
          role="combobox" aria-expanded={results.length > 0} aria-controls="pick-results" aria-label="Find medicine" aria-activedescendant={results[cursor] ? `pick-${results[cursor].id}` : undefined} />
      </div>
      {results.length > 0 && (
        <div id="pick-results" role="listbox" className="card card-flush" aria-label="Matching medicines">
          {results.map((m, i) => {
            const have = stock.get(m.id) ?? 0;
            const level = m.ladder.length >= 2 ? 1 : 0;
            return (
              <div key={m.id} id={`pick-${m.id}`} role="option" aria-selected={i === cursor} onMouseDown={(e) => { e.preventDefault(); pick(m); }} onMouseEnter={() => setCursor(i)}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", cursor: "pointer", background: i === cursor ? "var(--brand-soft)" : undefined, borderTop: i ? "1px solid var(--line-soft)" : undefined }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{m.brand} {m.strength}</strong> <ScheduleBadge schedule={m.schedule} />
                  <div className="muted" style={{ fontSize: 12 }}>{m.salt} · {m.company} · rack {m.rack}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong className="num">{formatMoney(unitPrice(m.ladder, m.mrpPerPack, level))}</strong><span className="muted"> /{m.ladder[level].unit}</span>
                  <div style={{ fontSize: 12, color: have === 0 ? "var(--act-ink)" : "var(--muted)" }}>{have === 0 ? "Out of stock" : describeQuantity(m.ladder, have)}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
