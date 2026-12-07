import React, { useMemo, useState } from "react";
import { daysBetween, formatDayMonth } from "@shared/core/time";
import type { Medicine } from "@shared/contracts/medicine";
import { describeQuantity } from "@shared/pharmacy/units";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Segmented } from "../../components/ui/Segmented";
import { EmptyState, ErrorState, SkeletonRows } from "../../components/ui/States";
import { useToast } from "../../components/ui/toast-store";
import { TODAY } from "../../services/mock/seed";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";

type Register = "all" | "controlled";

export const RecordsScreen: React.FC = () => {
  const showToast = useToast((s) => s.show);
  const [register, setRegister] = useState<Register>("all");
  const rows = useApi(() => call("records:rx-register", { onlyControlled: register === "controlled" }), [register]);
  const meds = useApi(() => call("medicines:list", { query: "" }));
  const settings = useApi(() => call("settings:get"));
  const byId = useMemo(() => new Map<string, Medicine>((meds.data ?? []).map((m) => [m.id, m])), [meds.data]);
  const licenceDays = settings.data ? daysBetween(TODAY, settings.data.licenceExpiry) : null;

  return (
    <div className="screen">
      <PageHeader title="Rx & licence records" summary="Every prescription sale is recorded from the bill. Controlled medicines keep their own register for inspection."
        actions={<><Segmented label="Register" value={register} onChange={setRegister} options={[{ value: "all", label: "All Rx sales" }, { value: "controlled", label: "Controlled register" }]} /><Button onClick={() => showToast("Register sent to print preview")}>Print register</Button></>} />
      <div className="grid grid-kpi">
        <div className="card"><div className="kpi-label">Drug sale licence</div><div className="kpi-value">{settings.data?.drugLicenceNo ?? "—"}</div>{licenceDays !== null && <div className="kpi-foot"><Badge tone={licenceDays <= 90 ? "watch" : "good"}>{licenceDays} days left</Badge> renew before {settings.data && formatDayMonth(settings.data.licenceExpiry)}</div>}</div>
        <div className="card"><div className="kpi-label">Qualified person on duty</div><div className="kpi-value">Asif Khan</div><div className="kpi-foot">Pharmacist reg. on file</div></div>
        <div className="card"><div className="kpi-label">Controlled sales this week</div><div className="kpi-value">{(rows.data ?? []).filter((r) => r.isControlled).length}</div><div className="kpi-foot">Each with doctor and slip</div></div>
      </div>
      {rows.error && <ErrorState message={rows.error} onRetry={rows.reload} />}
      <Card isFlush>
        {!rows.data ? <div style={{ padding: 18 }}><SkeletonRows /></div> : rows.data.length === 0 ? <EmptyState title="No entries" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Bill</th><th>Patient</th><th>Doctor</th><th>Slip</th><th>Medicine</th><th>Batch</th><th className="right">Qty</th></tr></thead>
              <tbody>
                {rows.data.map((r) => {
                  const m = byId.get(r.medicineId);
                  return (
                    <tr key={r.id}>
                      <td className="num muted">{formatDayMonth(r.date)}</td>
                      <td>{r.billNo}</td>
                      <td className="strong">{r.patient}</td>
                      <td>{r.doctor}</td>
                      <td className="muted">{r.slipRef}</td>
                      <td>{m ? `${m.brand} ${m.strength}` : r.medicineId} {r.isControlled && <Badge tone="act">Controlled</Badge>}</td>
                      <td>{r.batchNo}</td>
                      <td className="right num">{m ? describeQuantity(m.ladder, r.quantity) : r.quantity}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
