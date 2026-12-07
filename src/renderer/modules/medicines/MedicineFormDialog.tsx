import React, { useState } from "react";
import { rupees } from "@shared/core/money";
import { DOSAGE_FORMS, MedicineDraftSchema, type Medicine, type MedicineDraft, type Schedule } from "@shared/contracts/medicine";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { Field } from "../../components/ui/Field";
import { Segmented } from "../../components/ui/Segmented";
import { call, friendlyError } from "../../services/api";

type PackKind = "box-strip" | "single";

const BLANK: MedicineDraft = {
  brand: "", salt: "", strength: "", form: "tablet", company: "", rack: "",
  ladder: [{ unit: "box", plural: "boxes", holds: 10 }, { unit: "strip", plural: "strips", holds: 10 }, { unit: "tab", plural: "tabs", holds: 1 }],
  mrpPerPack: 0, schedule: "otc", reorderLevel: 0, isActive: true
};

function ladderFor(kind: PackKind, strips: number, perStrip: number, baseUnit: string): MedicineDraft["ladder"] {
  if (kind === "single") return [{ unit: baseUnit, plural: baseUnit === "pc" ? "pcs" : baseUnit, holds: 1 }];
  return [{ unit: "box", plural: "boxes", holds: strips }, { unit: "strip", plural: "strips", holds: perStrip }, { unit: baseUnit, plural: `${baseUnit}s`, holds: 1 }];
}

interface Props { readonly medicine: Medicine | null; readonly onClose: () => void; readonly onSaved: (m: Medicine) => void; }

export const MedicineFormDialog: React.FC<Props> = ({ medicine, onClose, onSaved }) => {
  const start = medicine ?? BLANK;
  const [draft, setDraft] = useState<MedicineDraft>(start);
  const [kind, setKind] = useState<PackKind>(start.ladder.length === 1 ? "single" : "box-strip");
  const [strips, setStrips] = useState(start.ladder.length === 3 ? start.ladder[0].holds : 10);
  const [perStrip, setPerStrip] = useState(start.ladder.length === 3 ? start.ladder[1].holds : 10);
  const [baseUnit, setBaseUnit] = useState(start.ladder[start.ladder.length - 1].unit);
  const [mrp, setMrp] = useState(start.mrpPerPack ? String(start.mrpPerPack / 100) : "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const set = <K extends keyof MedicineDraft>(key: K, value: MedicineDraft[K]) => { setError(null); setDraft((d) => ({ ...d, [key]: value })); };

  const save = async () => {
    const candidate = { ...draft, ladder: ladderFor(kind, strips, perStrip, baseUnit), mrpPerPack: rupees(Number(mrp) || 0) };
    const parsed = MedicineDraftSchema.safeParse(candidate);
    if (!parsed.success || candidate.mrpPerPack === 0) { setError("Brand, salt and a price are needed."); return; }
    setIsSaving(true);
    try { onSaved(await call("medicines:save", { id: medicine?.id ?? null, draft: parsed.data })); }
    catch (e) { setError(friendlyError(e)); }
    finally { setIsSaving(false); }
  };

  return (
    <Dialog title={medicine ? `Edit ${medicine.brand}` : "Add medicine"} subtitle="Pack size decides how strips and loose tablets are priced." onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={isSaving}>{isSaving ? "Saving…" : "Save medicine"}</Button></>}>
      <div className="form-grid">
        <Field label="Brand name">{(id) => <input id={id} className="input" value={draft.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Augmentin" />}</Field>
        <Field label="Strength">{(id) => <input id={id} className="input" value={draft.strength} onChange={(e) => set("strength", e.target.value)} placeholder="625mg" />}</Field>
        <Field label="Salt / generic" className="grow">{(id) => <input id={id} className="input" value={draft.salt} onChange={(e) => set("salt", e.target.value)} placeholder="Amoxicillin + Clavulanic acid" />}</Field>
        <Field label="Company">{(id) => <input id={id} className="input" value={draft.company} onChange={(e) => set("company", e.target.value)} placeholder="GSK" />}</Field>
        <Field label="Form">{(id) => <select id={id} className="select" value={draft.form} onChange={(e) => set("form", e.target.value as MedicineDraft["form"])}>{DOSAGE_FORMS.map((f) => <option key={f}>{f}</option>)}</select>}</Field>
        <Field label="Rack">{(id) => <input id={id} className="input" value={draft.rack} onChange={(e) => set("rack", e.target.value)} placeholder="A3" />}</Field>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <strong>Packing</strong>
        <Segmented label="Packing" value={kind} onChange={setKind} options={[{ value: "box-strip", label: "Box → strips → units" }, { value: "single", label: "Single item (bottle, inhaler)" }]} />
        <div className="form-grid">
          {kind === "box-strip" && <Field label="Strips in a box">{(id) => <input id={id} className="input" type="number" min={1} value={strips} onChange={(e) => setStrips(Math.max(1, Number(e.target.value)))} />}</Field>}
          {kind === "box-strip" && <Field label="Units in a strip">{(id) => <input id={id} className="input" type="number" min={1} value={perStrip} onChange={(e) => setPerStrip(Math.max(1, Number(e.target.value)))} />}</Field>}
          <Field label="Smallest unit">{(id) => <select id={id} className="select" value={baseUnit} onChange={(e) => setBaseUnit(e.target.value)}>{["tab", "cap", "btl", "pc", "vial", "tube"].map((u) => <option key={u}>{u}</option>)}</select>}</Field>
          <Field label={kind === "single" ? "Retail price (Rs)" : "Retail price per box (Rs)"}>{(id) => <input id={id} className="input num" inputMode="decimal" value={mrp} onChange={(e) => { setError(null); setMrp(e.target.value.replace(/[^\d.]/g, "")); }} placeholder="2280" />}</Field>
        </div>
      </div>
      <div className="form-grid">
        <Field label="Sale rule" hint="Controlled medicines also need a register entry">
          {(id) => <select id={id} className="select" value={draft.schedule} onChange={(e) => set("schedule", e.target.value as Schedule)}><option value="otc">OTC · sell freely</option><option value="rx">Rx · prescription needed</option><option value="controlled">Controlled · Rx + register</option></select>}
        </Field>
        <Field label="Reorder when below (smallest units)">{(id) => <input id={id} className="input" type="number" min={0} value={draft.reorderLevel} onChange={(e) => set("reorderLevel", Math.max(0, Number(e.target.value)))} />}</Field>
      </div>
      {error && <div className="banner banner-act" role="alert">{error}</div>}
    </Dialog>
  );
};
