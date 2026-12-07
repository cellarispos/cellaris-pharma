import React, { useEffect, useState } from "react";
import { daysBetween, formatDayMonth } from "@shared/core/time";
import { StoreSettingsSchema, type StoreSettings } from "@shared/contracts/settings";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { PageHeader } from "../../components/ui/PageHeader";
import { Tabs } from "../../components/ui/Segmented";
import { ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call, friendlyError } from "../../services/api";
import { useApi } from "../../services/useApi";

type Section = "store" | "printing" | "stock" | "staff" | "backup";
const SECTIONS: ReadonlyArray<{ value: Section; label: string }> = [
  { value: "store", label: "Store" }, { value: "printing", label: "Receipt & printers" }, { value: "stock", label: "Stock rules" }, { value: "staff", label: "Staff" }, { value: "backup", label: "Backup" }
];
const LICENCE_WARN_DAYS = 90;
const ROLE_LABEL = { OWNER: "Owner", MANAGER: "Manager", SALESMAN: "Salesman" } as const;

const Toggle: React.FC<{ readonly label: string; readonly hint: string; readonly checked: boolean; readonly onChange: (v: boolean) => void }> = ({ label, hint, checked, onChange }) => (
  <label className="switch-row"><span><strong>{label}</strong><small>{hint}</small></span><input type="checkbox" className="check" checked={checked} onChange={(e) => onChange(e.target.checked)} /></label>
);

export const SettingsScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const loaded = useApi(() => call("settings:get"));
  const staff = useApi(() => call("staff:list"));
  const [form, setForm] = useState<StoreSettings | null>(null);
  const [section, setSection] = useState<Section>("store");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (loaded.data) setForm(loaded.data); }, [loaded.data]);

  if (loaded.error) return <div className="screen"><ErrorState message={loaded.error} onRetry={loaded.reload} /></div>;
  if (!form) return <div className="screen"><PageHeader title="Settings" /><SkeletonRows rows={6} /></div>;

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => { setError(null); setForm((f) => (f ? { ...f, [key]: value } : f)); };
  const text = (key: "storeName" | "address" | "phone" | "drugLicenceNo" | "ntn" | "receiptFooter" | "backupFolder", label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id, note) => <input id={id} aria-describedby={note} className="input" value={form[key]} onChange={(e) => set(key, e.target.value)} />}</Field>
  );
  const isDirty = JSON.stringify(form) !== JSON.stringify(loaded.data);
  const licenceDays = daysBetween(TODAY, form.licenceExpiry);

  const save = async () => {
    const parsed = StoreSettingsSchema.safeParse(form);
    if (!parsed.success) { setError("Store name is needed, and numbers must be in range."); return; }
    try { await call("settings:save", parsed.data); showToast("Settings saved"); loaded.reload(); }
    catch (e) { setError(friendlyError(e)); }
  };

  return (
    <div className="screen">
      <PageHeader title="Settings" summary="Store details, receipts, stock rules, staff and backup."
        actions={<><Button variant="ghost" disabled={!isDirty} onClick={() => loaded.data && setForm(loaded.data)}>Undo changes</Button><Button variant="primary" disabled={!isDirty} onClick={save}>Save settings</Button></>} />
      {licenceDays <= LICENCE_WARN_DAYS && <div className="banner banner-watch" role="status">Drug sale licence {form.drugLicenceNo} expires on {formatDayMonth(form.licenceExpiry)} ({licenceDays} days). Start the renewal now.</div>}
      {error && <ErrorState message={error} />}
      <Card>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Tabs label="Settings section" value={section} onChange={setSection} options={SECTIONS} />
          {section === "store" && (
            <div className="form-grid">
              {text("storeName", "Store name")}
              {text("phone", "Phone")}
              {text("address", "Address")}
              {text("drugLicenceNo", "Drug sale licence no.")}
              <Field label="Licence valid until">{(id) => <input id={id} className="input" type="date" value={form.licenceExpiry} onChange={(e) => set("licenceExpiry", e.target.value)} />}</Field>
              {text("ntn", "NTN", "Printed on receipts when filled")}
            </div>
          )}
          {section === "printing" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="form-grid">
                <Field label="Receipt printer">{(id) => <select id={id} className="select" value={form.receiptPrinter} onChange={(e) => set("receiptPrinter", e.target.value)}><option>Black Copper BC-85AC (USB)</option><option>Epson TM-T20 (USB)</option><option>Windows default printer</option></select>}</Field>
                <Field label="Paper width">{(id) => <select id={id} className="select" value={form.paperWidth} onChange={(e) => set("paperWidth", e.target.value as StoreSettings["paperWidth"])}><option>80mm</option><option>58mm</option></select>}</Field>
                <Field label="Shelf label printer">{(id) => <select id={id} className="select" value={form.labelPrinter} onChange={(e) => set("labelPrinter", e.target.value)}><option>None</option><option>Zebra GK420 (USB)</option></select>}</Field>
              </div>
              {text("receiptFooter", "Receipt footer", "Return policy or a thank-you line")}
              <Toggle label="Print Urdu line on receipt" hint="Store name and footer in Urdu under the English" checked={form.printUrduOnReceipt} onChange={(v) => set("printUrduOnReceipt", v)} />
              <div><Button onClick={() => showToast("Test receipt sent to the printer")}>Print test receipt</Button></div>
            </div>
          )}
          {section === "stock" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="form-grid">
                <Field label="Warn about expiry (days before)" hint="Dashboard and Expiry screen use this">{(id, note) => <input id={id} aria-describedby={note} className="input" type="number" min={7} max={365} value={form.expiryWarnDays} onChange={(e) => set("expiryWarnDays", Number(e.target.value))} />}</Field>
                <Field label="Highest discount a salesman may give (%)">{(id) => <input id={id} className="input" type="number" min={0} max={100} value={form.maxDiscountPercent} onChange={(e) => set("maxDiscountPercent", Number(e.target.value))} />}</Field>
              </div>
              <Toggle label="Sell loose tablets" hint="Lets the counter sell single tablets from a strip" checked={form.allowLooseTablets} onChange={(v) => set("allowLooseTablets", v)} />
            </div>
          )}
          {section === "staff" && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last seen</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>{(staff.data ?? []).map((s) => (
                  <tr key={s.id}><td className="strong">{s.name}</td><td>{ROLE_LABEL[s.role]}</td><td>{s.isActive ? <Badge tone="good">Active</Badge> : <Badge>Disabled</Badge>}</td><td className="muted">{s.lastSeen}</td><td><Button size="sm" variant="ghost" onClick={() => showToast(`PIN reset for ${s.name}`)}>Reset PIN</Button></td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {section === "backup" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {text("backupFolder", "Backup folder", "A USB drive or a second disk is safest")}
              <Toggle label="Back up every night" hint="At closing time, and keeps the last 30 copies" checked={form.backupDaily} onChange={(v) => set("backupDaily", v)} />
              <div className="banner banner-good">Last backup: today 00:05 · 4.2 MB</div>
              <div className="page-actions"><Button onClick={() => showToast("Backup started")}>Back up now</Button><Button variant="ghost" onClick={() => showToast("Restore asks for the owner PIN")}>Restore…</Button></div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
