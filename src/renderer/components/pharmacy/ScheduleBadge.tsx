import React from "react";
import type { Schedule } from "@shared/contracts/medicine";
import { Badge } from "../ui/Badge";

const LABEL: Record<Schedule, string> = { otc: "OTC", rx: "Rx", controlled: "Controlled" };

export const ScheduleBadge: React.FC<{ readonly schedule: Schedule }> = ({ schedule }) => (
  <Badge tone={schedule === "controlled" ? "act" : schedule === "rx" ? "info" : "neutral"}>{LABEL[schedule]}</Badge>
);
