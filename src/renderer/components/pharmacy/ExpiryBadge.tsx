import React from "react";
import type { IsoDate } from "@shared/core/time";
import { describeDaysLeft, expiryBucket, type ExpiryBucket } from "@shared/pharmacy/expiry";
import { Badge, type Tone } from "../ui/Badge";

const TONE: Record<ExpiryBucket, Tone> = { expired: "act", within30: "act", within90: "watch", within180: "neutral", ok: "good" };

/** Days left with colour: red ≤ 30 days or expired, amber ≤ 90, grey ≤ 180, green beyond. */
export const ExpiryBadge: React.FC<{ readonly expiry: IsoDate; readonly today: IsoDate }> = ({ expiry, today }) => (
  <Badge tone={TONE[expiryBucket(expiry, today)]}>{describeDaysLeft(expiry, today)}</Badge>
);
