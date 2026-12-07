import React from "react";
import { Icon, type IconName } from "./Icon";

interface KpiCardProps {
  readonly icon: IconName;
  readonly value: string;
  readonly label: string;
  readonly chip?: React.ReactNode;
  readonly foot?: string;
  readonly onOpen?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({ icon, value, label, chip, foot, onOpen }) => {
  const body = (
    <div className="kpi">
      <span className="kpi-icon"><Icon name={icon} size={24} strokeWidth={2} /></span>
      <div>
        <div className="kpi-value num">{value}</div>
        <div className="kpi-label">{label}</div>
        <div className="kpi-foot">{chip}{foot && <span>{foot}</span>}</div>
      </div>
    </div>
  );
  if (!onOpen) return <div className="card">{body}</div>;
  return <button type="button" className="card" onClick={onOpen} style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }}>{body}</button>;
};
