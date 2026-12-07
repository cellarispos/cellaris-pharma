import React, { useMemo, useState } from "react";
import { formatMoney, sumPaisa } from "@shared/core/money";
import type { Medicine } from "@shared/contracts/medicine";
import type { ReorderRow } from "@shared/contracts/records";
import { describeQuantity } from "@shared/pharmacy/units";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

const URGENT_DAYS = 3;
const WATCH_DAYS = 7;

async function load() {
  const [rows, medicines, suppliers] = await Promise.all([call("reorder:suggestions"), call("medicines:list", { query: "" }), call("suppliers:list")]);
  return { rows, medicines, suppliers };
}

function orderText(supplier: string, lines: ReadonlyArray<{ name: string; packs: number; unit: string }>): string {
  return [`Order for ${supplier} from Al-Shifa Medical Store:`, ...lines.map((l, i) => `${i + 1}. ${l.name} × ${l.packs} ${l.unit}`), "Please confirm rates. Shukriya."].join("\n");
}

export const ReorderScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const { data, error, reload } = useApi(load);
  const [packs, setPacks] = useState<Record<string, number>>({});
  const meds = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);

  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (!data) return <div className="screen"><PageHeader title="Reorder" /><SkeletonRows rows={6} /></div>;

  const qty = (r: ReorderRow) => packs[r.medicineId] ?? r.suggestPacks;
  const groups = data.suppliers.map((s) => ({ supplier: s, rows: data.rows.filter((r) => r.supplierId === s.id) })).filter((g) => g.rows.length > 0);

  const copy = async (name: string, rows: readonly ReorderRow[]) => {
    const text = orderText(name, rows.filter((r) => qty(r) > 0).map((r) => { const m = meds.get(r.medicineId); return { name: m ? `${m.brand} ${m.strength}` : r.medicineId, packs: qty(r), unit: m?.ladder[0].plural ?? "packs" }; }));
    try { await navigator.clipboard.writeText(text); showToast(`Order for ${name} copied: paste it in WhatsApp`); } catch { showToast(text); }
  };

  return (
    <div className="screen">
      <PageHeader title="Reorder suggestions" summary="Based on the last 30 days of sales: enough for 2 days of delivery plus 2 weeks on the shelf. Change any quantity before sending." />
      {groups.length === 0 ? <Card><EmptyState title="Nothing to order" hint="Every medicine has more than two weeks of stock." /></Card> : groups.map(({ supplier, rows }) => (
        <Card key={supplier.id} isFlush title={supplier.name} subtitle={`${rows.length} medicines · about ${formatMoney(sumPaisa(rows.map((r) => r.costPerPack * qty(r))))} at last cost`}
          actions={<Button variant="primary" onClick={() => copy(supplier.name, rows)}>Copy order for WhatsApp</Button>}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Medicine</th><th className="right">In stock</th><th className="right">Sells per day</th><th>Lasts</th><th>Order (packs)</th><th className="right">Cost</th></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const m = meds.get(r.medicineId);
                  if (!m) return null;
                  return (
                    <tr key={r.medicineId}>
                      <td className="strong">{m.brand} {m.strength}</td>
                      <td className="right num">{describeQuantity(m.ladder, r.inStock)}</td>
                      <td className="right num">{r.soldPerDay.toFixed(1)} {m.ladder[m.ladder.length - 1].plural}</td>
                      <td><Badge tone={r.daysOfCover <= URGENT_DAYS ? "act" : r.daysOfCover <= WATCH_DAYS ? "watch" : "neutral"}>{r.daysOfCover} days</Badge></td>
                      <td><input className="input input-qty" type="number" min={0} aria-label={`Packs of ${m.brand} to order`} value={qty(r)} onChange={(e) => setPacks((p) => ({ ...p, [r.medicineId]: Math.max(0, Math.floor(Number(e.target.value)) || 0) }))} /> <small className="muted">{m.ladder[0].plural}</small></td>
                      <td className="right num">{formatMoney(r.costPerPack * qty(r))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </div>
  );
};
