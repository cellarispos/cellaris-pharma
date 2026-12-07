import React from "react";

interface CardProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly actions?: React.ReactNode;
  readonly isFlush?: boolean;
  readonly className?: string;
  readonly children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, subtitle, actions, isFlush = false, className = "", children }) => (
  <section className={["card", isFlush ? "card-flush" : "", className].filter(Boolean).join(" ")} aria-label={title}>
    {(title || actions) && (
      <div className="card-head" style={isFlush ? { padding: "16px 18px 0" } : undefined}>
        <div>
          {title && <h2>{title}</h2>}
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions}
      </div>
    )}
    {children}
  </section>
);
