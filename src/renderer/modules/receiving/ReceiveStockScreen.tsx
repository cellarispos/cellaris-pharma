import React, { useMemo, useRef, useState } from "react";
import { formatMoney, rupees, sumPaisa } from "@shared/core/money";
import { formatMonthYear, type IsoDate } from "@shared/core/time";
import type { Medicine } from "@shared/contracts/medicine";
import { parseGs1 } from "@shared/pharmacy/barcode-2d";
import { EXPIRY_WINDOWS, daysToExpiry } from "@shared/pharmacy/expiry";
import { searchMedicines } from "@shared/pharmacy/medicine-search";
import { mulDiv } from "@shared/core/money";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

interface GrnLine {
  readonly key: string;
  readonly medicineId: string;
  readonly batchNo: string;
  readonly expiry: IsoDate | "";
  readonly packs: number;
  readonly costPerPack: number;
  readonly mrpPerPack: number;
}

/** GTIN 08960001234567 · expiry 31 May 2028 · batch AG2601 · serial SN100045 */
const SAMPLE_SCAN = "]d201089600012345671728053110AG2601\u001d21SN100045";
const PERCENT = 100;

async function load() {
  const [medicines, suppliers] = await Promise.all([call("medicines:list", { query: "" }), call("suppliers:list")]);
  return { medicines, suppliers };
}

function lineFor(m: Medicine, batchNo = "", expiry: IsoDate | "" = ""): GrnLine {
  return { key: `${m.id}-${batchNo}-${Math.random().toString(36).slice(2, 7)}`, medicineId: m.id, batchNo, expiry, packs: 1, costPerPack: mulDiv(m.mrpPerPack, 85, PERCENT), mrpPerPack: m.mrpPerPack };
}

export const ReceiveStockScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const { data, error, isLoading, reload } = useApi(load);
  const [supplierId, setSupplierId] = useState("");
  const [invoice, setInvoice] = useState("");
  const [scan, setScan] = useState("");
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [lines, setLines] = useState<GrnLine[]>([]);
  const scanInput = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);

  if (error) return <div className="screen"><ErrorState message={error} onRetry={reload} /></div>;
  if (isLoading || !data) return <div className="screen"><PageHeader title="Receive stock" /><SkeletonRows rows={6} /></div>;

  const addFromScan = (text: string) => {
    const pack = parseGs1(text);
    if (pack) {
      const m = data.medicines.find((x) => x.gtin === pack.gtin);
      if (!m) { setScanNote(`Code ${pack.gtin} is not linked to a medicine yet. Add it in Medicines first.`); return; }
      setLines((ls) => [...ls, lineFor(m, pack.batch ?? "", pack.expiry ?? "")]);
      setScanNote(`${m.brand}: batch ${pack.batch ?? "?"}, expiry ${pack.expiry ? formatMonthYear(pack.expiry) : "?"} filled from the 2D code.`);
    } else {
      const [m] = searchMedicines(data.medicines, text, 1);
      if (!m) { setScanNote("No medicine found. Try the brand name."); return; }
      setLines((ls) => [...ls, lineFor(m)]);
      setScanNote(`${m.brand} added: type its batch and expiry.`);
    }
    setScan("");
    scanInput.current?.focus();
  };
  const patch = (key: string, p: Partial<GrnLine>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const total = sumPaisa(lines.map((l) => l.costPerPack * l.packs));
  const missing = lines.some((l) => !l.batchNo || !l.expiry);
  const canSave = supplierId !== "" && invoice.trim() !== "" && lines.length > 0 && !missing;

  return (
    <div className="screen">
      <PageHeader title="Receive stock" summary="Scan the 2D code on each pack: batch and expiry fill in by themselves." />
      <Card>
        <div className="toolbar">
          <Field label="Distributor">{(id) => <select id={id} className="select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}><option value="">Choose…</option>{data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}</Field>
          <Field label="Their bill number">{(id) => <input id={id} className="input" value={invoice} onChange={(e) => setInvoice(e.target.value)} placeholder="PD-88213" />}</Field>
          <Field label="Scan or type medicine" className="grow" hint={scanNote ?? undefined}>
            {(id, note) => (
              <div className="input-with-icon">
                <Icon name="scan" />
                <input id={id} ref={scanInput} aria-describedby={note} className="input" value={scan} onChange={(e) => setScan(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && scan.trim()) { e.preventDefault(); addFromScan(scan); } }} placeholder="Scan the pack, or type a brand and press Enter" />
              </div>
            )}
          </Field>
          <Button onClick={() => addFromScan(SAMPLE_SCAN)}>Try a sample scan</Button>
        </div>
      </Card>
      <Card isFlush title={`Items · ${lines.length}`} subtitle={lines.length ? `Bill total at cost ${formatMoney(total)}` : undefined}>
        {lines.length === 0 ? <EmptyState title="Nothing scanned yet" hint="Scan the first pack, or press “Try a sample scan”." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Packs</th><th className="right">Cost / pack (Rs)</th><th className="right">Printed / pack</th><th className="right">Margin</th><th><span className="sr-only">Remove</span></th></tr></thead>
              <tbody>
                {lines.map((l) => {
                  const m = byId.get(l.medicineId);
                  if (!m) return null;
                  const isShortDated = l.expiry !== "" && daysToExpiry(l.expiry, TODAY) <= EXPIRY_WINDOWS.plan;
                  const margin = l.mrpPerPack ? Math.round(((l.mrpPerPack - l.costPerPack) / l.mrpPerPack) * PERCENT) : 0;
                  return (
                    <tr key={l.key}>
                      <td className="strong">{m.brand} {m.strength}<br /><small className="muted">{m.ladder[0].unit}</small></td>
                      <td><input className="input" style={{ height: 36, width: 110 }} aria-label="Batch number" value={l.batchNo} onChange={(e) => patch(l.key, { batchNo: e.target.value.toUpperCase() })} /></td>
                      <td>
                        <input className="input" type="month" style={{ height: 36, width: 150 }} aria-label="Expiry month" value={l.expiry.slice(0, 7)} onChange={(e) => { const [y, mo] = e.target.value.split("-").map(Number); patch(l.key, { expiry: e.target.value ? new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10) : "" }); }} />
                        {isShortDated && <div style={{ fontSize: 12, color: "var(--watch-ink)" }}>Short expiry: check before accepting</div>}
                      </td>
                      <td><input className="input" type="number" min={1} style={{ height: 36, width: 72 }} aria-label="Packs" value={l.packs} onChange={(e) => patch(l.key, { packs: Math.max(1, Number(e.target.value)) })} /></td>
                      <td className="right"><input className="input num" style={{ height: 36, width: 110, textAlign: "right" }} aria-label="Cost per pack" value={l.costPerPack / 100} onChange={(e) => patch(l.key, { costPerPack: rupees(Number(e.target.value) || 0) })} /></td>
                      <td className="right num">{formatMoney(l.mrpPerPack)}</td>
                      <td className="right num" style={{ color: margin < 10 ? "var(--act-ink)" : undefined }}>{margin}%</td>
                      <td><button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${m.brand}`} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}><Icon name="trash" size={16} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="page-actions" style={{ justifyContent: "flex-end" }}>
        {missing && <span className="muted">Every line needs a batch and an expiry.</span>}
        <Button variant="primary" size="lg" disabled={!canSave} onClick={() => { showToast(`Stock received · ${lines.length} lines · ${formatMoney(total)} added to the distributor's ledger`); setLines([]); setInvoice(""); }}>Save &amp; add to stock</Button>
      </div>
    </div>
  );
};
