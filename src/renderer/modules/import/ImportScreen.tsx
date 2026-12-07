import React, { useState } from "react";
import { IMPORT_FIELDS, guessMapping, type ImportField } from "@shared/pharmacy/import-mapping";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";
import { useToast } from "../../components/ui/toast-store";
import { SAMPLE_FILE_NAME, SAMPLE_HEADERS, SAMPLE_ROWS } from "./import-sample";

type Step = "file" | "columns" | "check" | "done";
const STEPS: ReadonlyArray<{ value: Step; label: string }> = [
  { value: "file", label: "Choose file" }, { value: "columns", label: "Match columns" }, { value: "check", label: "Check rows" }, { value: "done", label: "Import" }
];
const FIELD_LABEL: Record<ImportField, string> = {
  brand: "Brand name", strength: "Strength", salt: "Salt / generic", company: "Company", packing: "Packing", mrp: "Retail price", cost: "Cost price",
  batch: "Batch", expiry: "Expiry", quantity: "Quantity", rack: "Rack", skip: "Don't import"
};
const REQUIRED: readonly ImportField[] = ["brand", "mrp"];

function rowProblem(row: readonly string[], mapping: readonly ImportField[], seen: Set<string>): string | null {
  const value = (f: ImportField) => row[mapping.indexOf(f)] ?? "";
  if (!value("brand")) return "No brand name";
  if (!/^\d+(\.\d+)?$/.test(value("mrp"))) return "Price is not a number";
  const key = `${value("brand").toLowerCase()}|${value("batch")}`;
  if (seen.has(key)) return "Same brand and batch twice";
  seen.add(key);
  return mapping.includes("expiry") && !/^\d{1,2}\/\d{4}$/.test(value("expiry")) ? "Expiry should be MM/YYYY" : null;
}

export const ImportScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const [step, setStep] = useState<Step>("file");
  const [mapping, setMapping] = useState<ImportField[]>(() => guessMapping(SAMPLE_HEADERS));
  const missing = REQUIRED.filter((f) => !mapping.includes(f));
  const seen = new Set<string>();
  const checked = SAMPLE_ROWS.map((row) => ({ row, problem: rowProblem(row, mapping, seen) }));
  const good = checked.filter((c) => !c.problem).length;
  const stepIndex = STEPS.findIndex((s) => s.value === step);

  return (
    <div className="screen">
      <PageHeader title="Data import" summary="Bring medicines and opening stock from Excel or your old software. Nothing is saved until the last step." />
      <ol className="steps" aria-label="Import steps">
        {STEPS.map((s, i) => <li key={s.value} aria-current={s.value === step ? "step" : undefined} className={i < stepIndex ? "is-done" : undefined}><span>{i < stepIndex ? "✓" : i + 1}</span>{s.label}</li>)}
      </ol>

      {step === "file" && (
        <Card>
          <div className="drop-zone">
            <Icon name="import" size={32} />
            <strong>Excel (.xlsx) or CSV from your old software</strong>
            <span className="muted">One row per batch: brand, salt, packing, prices, batch, expiry, quantity.</span>
            <div className="page-actions"><Button variant="primary" onClick={() => setStep("columns")}>Use sample file</Button><Button onClick={() => showToast("Opening files works in the desktop app (phase 2)")}>Choose file…</Button></div>
          </div>
        </Card>
      )}

      {step === "columns" && (
        <Card isFlush title={SAMPLE_FILE_NAME} subtitle="We guessed what each column means. Fix any guess that is wrong.">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Column in your file</th><th>Example</th><th>Import as</th></tr></thead>
              <tbody>
                {SAMPLE_HEADERS.map((h, i) => (
                  <tr key={h}>
                    <td className="strong">{h}</td>
                    <td className="muted">{SAMPLE_ROWS[0][i] || "—"}</td>
                    <td><select className="select" style={{ height: 36, maxWidth: 220 }} aria-label={`Import ${h} as`} value={mapping[i]} onChange={(e) => setMapping((m) => m.map((v, j) => (j === i ? (e.target.value as ImportField) : v)))}>{IMPORT_FIELDS.map((f) => <option key={f} value={f}>{FIELD_LABEL[f]}</option>)}</select></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="page-actions" style={{ padding: 16, justifyContent: "flex-end" }}>
            {missing.length > 0 && <span style={{ color: "var(--act-ink)" }}>Choose a column for: {missing.map((f) => FIELD_LABEL[f]).join(", ")}</span>}
            <Button variant="ghost" onClick={() => setStep("file")}>Back</Button>
            <Button variant="primary" disabled={missing.length > 0} onClick={() => setStep("check")}>Next: check rows</Button>
          </div>
        </Card>
      )}

      {step === "check" && (
        <Card isFlush title={`${good} of ${checked.length} rows ready`} subtitle="Rows with a problem are skipped. Fix them in the file and import again.">
          <div className="table-wrap">
            <table className="table">
              <thead><tr>{SAMPLE_HEADERS.filter((_, i) => mapping[i] !== "skip").map((h) => <th key={h}>{h}</th>)}<th>Status</th></tr></thead>
              <tbody>
                {checked.map(({ row, problem }) => (
                  <tr key={row.join("|")}>
                    {SAMPLE_HEADERS.map((h, i) => (mapping[i] === "skip" ? null : <td key={h}>{row[i]}</td>))}
                    <td>{problem ? <Badge tone="act">{problem}</Badge> : <Badge tone="good">Ready</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="page-actions" style={{ padding: 16, justifyContent: "flex-end" }}>
            <Button variant="ghost" onClick={() => setStep("columns")}>Back</Button>
            <Button variant="primary" disabled={good === 0} onClick={() => setStep("done")}>Import {good} rows</Button>
          </div>
        </Card>
      )}

      {step === "done" && (
        <Card>
          <div className="empty">
            <span className="kpi-icon"><Icon name="check" size={24} /></span>
            <strong>{good} rows imported</strong>
            <span>{checked.length - good} skipped. New medicines appear in Medicines; batches appear in Batch stock.</span>
            <Button onClick={() => { setStep("file"); setMapping(guessMapping(SAMPLE_HEADERS)); }}>Import another file</Button>
          </div>
        </Card>
      )}
    </div>
  );
};
