import React from "react";
import { Button } from "./Button";

export const EmptyState: React.FC<{ readonly title: string; readonly hint?: string; readonly action?: React.ReactNode }> = ({ title, hint, action }) => (
  <div className="empty"><strong>{title}</strong>{hint && <span>{hint}</span>}{action}</div>
);

export const ErrorState: React.FC<{ readonly message: string; readonly onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="banner banner-act" role="alert">
    <span style={{ flex: 1 }}>{message}</span>
    {onRetry && <Button size="sm" variant="ghost" onClick={onRetry}>Try again</Button>}
  </div>
);

export const SkeletonRows: React.FC<{ readonly rows?: number }> = ({ rows = 4 }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 10 }} aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" style={{ height: 22 }} />)}
  </div>
);
