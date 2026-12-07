import React, { useMemo, useState } from "react";
import type { Batch } from "@shared/contracts/batch";
import type { Medicine } from "@shared/contracts/medicine";
import { PageHeader } from "../../components/ui/PageHeader";
import { Segmented } from "../../components/ui/Segmented";
import { ErrorState, SkeletonRows } from "../../components/ui/States";
import { call } from "../../services/api";
import { useApi } from "../../services/useApi";
import { CustomerReturnPanel } from "./CustomerReturnPanel";
import { SupplierReturnPanel } from "./SupplierReturnPanel";

type Side = "customer" | "supplier";

async function load() {
  const [medicines, batches, suppliers] = await Promise.all([call("medicines:list", { query: "" }), call("batches:list", {}), call("suppliers:list")]);
  return { medicines, batches, suppliers };
}

export const ReturnsScreen: React.FC = () => {
  const { data, error, reload } = useApi(load);
  const [side, setSide] = useState<Side>("customer");
  const meds = useMemo(() => new Map<string, Medicine>((data?.medicines ?? []).map((m) => [m.id, m])), [data]);
  const batchMap = useMemo(() => new Map<string, Batch>((data?.batches ?? []).map((b) => [b.id, b])), [data]);

  return (
    <div className="screen">
      <PageHeader title="Returns" summary="Take back from customers against their bill, or send stock back to the distributor."
        actions={<Segmented label="Return type" value={side} onChange={setSide} options={[{ value: "customer", label: "From customer" }, { value: "supplier", label: "To distributor" }]} />} />
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data ? <SkeletonRows rows={6} /> : side === "customer"
        ? <CustomerReturnPanel medicines={meds} batches={batchMap} />
        : <SupplierReturnPanel medicines={meds} batches={data.batches} suppliers={data.suppliers} onDone={reload} />}
    </div>
  );
};
