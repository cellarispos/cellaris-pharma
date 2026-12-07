import React from "react";

interface PageHeaderProps {
  readonly title: string;
  readonly eyebrow?: string;
  readonly summary?: string;
  readonly actions?: React.ReactNode;
}

/** One-line plain-language summary under the title, actions on the right. */
export const PageHeader: React.FC<PageHeaderProps> = ({ title, eyebrow, summary, actions }) => (
  <header className="page-head">
    <div>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      {summary && <p>{summary}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
);
