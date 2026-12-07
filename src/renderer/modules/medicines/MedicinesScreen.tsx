import React, { useMemo, useState } from "react";
import { formatMoney } from "@shared/core/money";
import type { Medicine } from "@shared/contracts/medicine";
import { describeQuantity, unitPrice } from "@shared/pharmacy/units";
import { useApp } from "../../app/shell/app-store";
import { ScheduleBadge } from "../../components/pharmacy/ScheduleBadge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";
import { MedicineFormDialog } from "./MedicineFormDialog";

/** "10 strips × 6 tabs" or "btl". */
function packLabel(m: Medicine): string {
  if (m.ladder.length < 3) return m.ladder[0].unit;
  const [box, strip, unit] = m.ladder;
  return `${box.holds} ${box.holds === 1 ? strip.unit : strip.plural} × ${strip.holds} ${strip.holds === 1 ? unit.unit : unit.plural}`;
}

export const MedicinesScreen: React.FC = () => {
  const focus = useApp((s) => s.focusId);
  const go = useApp((s) => s.go);
  const showToast = useToast((s) => s.show);
  const [query, setQuery] = useState(focus ?? "");
  const [editing, setEditing] = useState<Medicine | "new" | null>(null);
  const meds = useApi(() => call("medicines:list", { query }), [query]);
  const batches = useApi(() => call("batches:list", {}));
  const stock = useMemo(() => {
    const t = new Map<string, number>();
    for (const b of batches.data ?? []) if (b.status === "sellable") t.set(b.medicineId, (t.get(b.medicineId) ?? 0) + b.quantity);
    return t;
  }, [batches.data]);

  return (
    <div className="screen">
      <PageHeader title="Medicines" summary="Brand, salt, packing and price. Search finds a medicine by brand or by salt." actions={<Button variant="primary" icon="plus" onClick={() => setEditing("new")}>Add medicine</Button>} />
      <div className="input-with-icon" style={{ maxWidth: 520 }}>
        <Icon name="search" />
        <input className="input" aria-label="Search medicines" placeholder="Search brand or salt (e.g. amox, paracetamol)" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {meds.error && <ErrorState message={meds.error} onRetry={meds.reload} />}
      <Card isFlush>
        {meds.isLoading && !meds.data ? <div style={{ padding: 18 }}><SkeletonRows /></div> : (meds.data ?? []).length === 0 ? (
          <EmptyState title="No medicine matches" hint="Check the spelling, or add it as a new medicine." action={<Button icon="plus" onClick={() => setEditing("new")}>Add medicine</Button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Medicine</th><th>Salt</th><th>Packing</th><th>Rule</th><th>Rack</th><th className="right">Price</th><th className="right">In stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {(meds.data ?? []).map((m) => {
                  const have = stock.get(m.id) ?? 0;
                  const isLow = have < m.reorderLevel;
                  return (
                    <tr key={m.id}>
                      <td><div className="strong">{m.brand} {m.strength}</div><small className="muted">{m.company} · {m.form}</small></td>
                      <td className="muted">{m.salt}</td>
                      <td>{packLabel(m)}</td>
                      <td><ScheduleBadge schedule={m.schedule} /></td>
                      <td>{m.rack}</td>
                      <td className="right num"><div className="strong">{formatMoney(m.mrpPerPack)}</div>{m.ladder.length > 1 && <small className="muted">{formatMoney(unitPrice(m.ladder, m.mrpPerPack, 1))}/{m.ladder[1].unit}</small>}</td>
                      <td className="right num" style={{ color: isLow ? "var(--act-ink)" : undefined, fontWeight: isLow ? 700 : undefined }}>{describeQuantity(m.ladder, have)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <Button size="sm" variant="ghost" onClick={() => go("stock", m.id)}>Batches</Button>
                        <Button size="sm" variant="ghost" icon="edit" aria-label={`Edit ${m.brand}`} onClick={() => setEditing(m)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {editing && <MedicineFormDialog medicine={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); showToast(`${m.brand} saved`); meds.reload(); }} />}
    </div>
  );
};
