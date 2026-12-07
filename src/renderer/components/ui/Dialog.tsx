import React, { useEffect, useRef } from "react";
import { Icon } from "./Icon";

interface DialogProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly onClose: () => void;
  readonly footer?: React.ReactNode;
  readonly children: React.ReactNode;
}

/** Modal dialog: Esc and the backdrop close it; focus moves inside on open. */
export const Dialog: React.FC<DialogProps> = ({ title, subtitle, onClose, footer, children }) => {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    panel.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={panel} className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialog-head">
          <div><h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div>
          <button type="button" className="icon-button" style={{ width: 36, height: 36, boxShadow: "none" }} onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        {children}
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>
  );
};
